import os, json, math, re
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai

# Load .env from the server directory (works regardless of cwd)
server_dir = Path(__file__).resolve().parent
load_dotenv(server_dir / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = None
if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)
    print(f"[OK] Gemini client initialized (key: ...{GEMINI_API_KEY[-6:]})")
else:
    print("[WARN] GEMINI_API_KEY not found in server/.env -- AI features disabled")

app = FastAPI(title="ReliefSync AI Backend", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class Task(BaseModel):
    id: Optional[str] = None
    title: str
    desc: Optional[str] = ""
    priority: str = "med"
    lat: float
    lng: float
    skills_req: list[str] = []
    status: str = "open"
    assigned_to: list[str] = []

class Volunteer(BaseModel):
    id: Optional[str] = None
    name: str
    skills: list[str] = []
    lat: float
    lng: float
    is_available: bool = True
    current_task: Optional[str] = None

class MatchRequest(BaseModel):
    task: Task
    volunteers: list[Volunteer]

class AIRequest(BaseModel):
    tasks: list[dict]
    volunteers: list[dict]

class VolunteerMatchRequest(BaseModel):
    volunteer: dict
    tasks: list[dict]

def haversine(lat1, lng1, lat2, lng2):
    R = 6371
    dlat, dlng = math.radians(lat2-lat1), math.radians(lng2-lng1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1))*math.cos(math.radians(lat2))*math.sin(dlng/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))

def calculate_match_score(task, volunteer):
    if task.skills_req:
        matched = set(volunteer.skills) & set(task.skills_req)
        skill_score = len(matched) / len(task.skills_req)
    else:
        skill_score = 1.0
    dist_km = haversine(volunteer.lat, volunteer.lng, task.lat, task.lng)
    distance_score = 1 / (1 + dist_km)
    avail = 1.0 if volunteer.is_available else 0.0
    boost = {"high": 0.15, "med": 0.05, "low": 0.0}.get(task.priority, 0)
    total = min((skill_score*0.5) + (distance_score*0.3) + (avail*0.2) + boost, 1.0)
    return {
        "volunteer_id": volunteer.id, "volunteer_name": volunteer.name,
        "task_id": task.id, "task_title": task.title,
        "score": round(total, 4), "skill_match": round(skill_score, 2),
        "distance_km": round(dist_km, 2), "distance_score": round(distance_score, 4),
        "is_available": volunteer.is_available,
        "matched_skills": list(set(volunteer.skills) & set(task.skills_req)),
        "missing_skills": list(set(task.skills_req) - set(volunteer.skills)),
        "priority": task.priority,
    }

def extract_json(text: str) -> dict:
    """Robustly extract JSON from Gemini response, handling markdown code blocks and extra text."""
    text = text.strip()
    
    # Strip markdown code fences
    fence_match = re.search(r'```(?:json)?\s*\n?(.*?)```', text, re.DOTALL)
    if fence_match:
        text = fence_match.group(1).strip()
    
    # Try direct parse first
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    
    # Try to find JSON object in the text
    brace_depth = 0
    start_idx = None
    for i, ch in enumerate(text):
        if ch == '{':
            if brace_depth == 0:
                start_idx = i
            brace_depth += 1
        elif ch == '}':
            brace_depth -= 1
            if brace_depth == 0 and start_idx is not None:
                try:
                    return json.loads(text[start_idx:i+1])
                except json.JSONDecodeError:
                    start_idx = None
    
    raise json.JSONDecodeError("No valid JSON found in response", text, 0)

def call_gemini(prompt):
    """Call Gemini API using the new google.genai SDK."""
    if not client:
        raise Exception("GEMINI_API_KEY not configured in server/.env")
    response = client.models.generate_content(
        model="gemini-2.0-flash",
        contents=prompt
    )
    return response.text.strip()

@app.get("/")
def health():
    return {
        "status": "operational",
        "service": "ReliefSync AI",
        "version": "1.0.0",
        "gemini_configured": client is not None,
    }

@app.post("/api/match")
def match_volunteers(request: MatchRequest):
    results = [calculate_match_score(request.task, v) for v in request.volunteers if v.is_available]
    results.sort(key=lambda x: x["score"], reverse=True)
    return {"task_id": request.task.id, "task_title": request.task.title, "top_matches": results[:3], "total_evaluated": len(results)}

def algorithmic_insights(tasks: list, volunteers: list) -> dict:
    """Generate rule-based insights when Gemini is unavailable."""
    suggestions = []
    
    high_tasks = [t for t in tasks if t.get("priority") == "high"]
    avail_vols = [v for v in volunteers if v.get("is_available")]
    
    # Insight 1: Critical task overload
    if len(high_tasks) > len(avail_vols):
        suggestions.append({
            "title": f"{len(high_tasks)} Critical Tasks, Only {len(avail_vols)} Volunteers Available",
            "description": f"There are {len(high_tasks)} high-priority tasks but only {len(avail_vols)} available volunteers. Immediate resource mobilization is required to prevent critical gaps in relief coverage.",
            "urgency": "critical",
            "action": "Use Auto-Assign to optimally distribute volunteers, then recruit additional responders"
        })
    elif high_tasks:
        suggestions.append({
            "title": f"{len(high_tasks)} Critical Tasks Need Priority Attention",
            "description": f"There are {len(high_tasks)} critical tasks active. Ensure volunteers with the right skills are dispatched to these first.",
            "urgency": "high",
            "action": "Review and assign volunteers to critical tasks immediately"
        })
    
    # Insight 2: Skill gap analysis
    all_required = []
    for t in tasks:
        all_required.extend(t.get("skills_req", []))
    vol_skills = []
    for v in avail_vols:
        vol_skills.extend(v.get("skills", []))
    gaps = set(all_required) - set(vol_skills)
    if gaps:
        suggestions.append({
            "title": f"Skill Gap: {', '.join(list(gaps)[:3])} Expertise Missing",
            "description": f"Tasks require {', '.join(list(gaps)[:3])} expertise but no available volunteer has these skills. This creates a critical capability gap in your response team.",
            "urgency": "high",
            "action": f"Recruit volunteers with {list(gaps)[0]} skills or reassign task requirements"
        })
    
    # Insight 3: Volunteer utilization
    total_vols = len(volunteers)
    if total_vols > 0:
        util_rate = round((1 - len(avail_vols) / total_vols) * 100)
        if util_rate > 80:
            suggestions.append({
                "title": f"High Volunteer Utilization ({util_rate}% Deployed)",
                "description": "Nearly all volunteers are currently deployed. Reserve capacity is critically low — any new emergency tasks will go unattended.",
                "urgency": "medium",
                "action": "Mark completed tasks as done to free up volunteer capacity"
            })
        elif util_rate < 30 and tasks:
            suggestions.append({
                "title": f"Low Deployment Rate ({util_rate}%) — Volunteers Idle",
                "description": f"{len(avail_vols)} volunteers are available but not assigned. Use Auto-Assign to match them to open tasks.",
                "urgency": "medium",
                "action": "Run Auto-Assign to optimize volunteer-to-task matching"
            })
    
    if not suggestions:
        suggestions.append({
            "title": "Operations Running Smoothly",
            "description": "Current volunteer coverage and task distribution appear balanced. Continue monitoring for new incoming tasks.",
            "urgency": "low",
            "action": "Maintain current deployment and monitor for escalations"
        })
    
    total_tasks = len(tasks)
    done = sum(1 for t in tasks if t.get("status") == "done")
    return {
        "suggestions": suggestions[:3],
        "summary": f"{total_tasks} active tasks, {len(avail_vols)} available volunteers — {done} tasks resolved.",
        "source": "algorithmic"
    }

@app.post("/api/ai/suggestions")
async def ai_suggestions(request: AIRequest):
    if not client:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not configured in server/.env")
    
    # Build a clear, concise context
    task_summary = []
    for t in request.tasks[:15]:  # limit to avoid token overflow
        task_summary.append({
            "title": t.get("title", "Unknown"),
            "priority": t.get("priority", "med"),
            "skills": t.get("skills_req", []),
            "location": [round(t.get("lat", 0), 3), round(t.get("lng", 0), 3)],
        })
    
    vol_summary = []
    for v in request.volunteers[:15]:
        vol_summary.append({
            "name": v.get("name", "Unknown"),
            "skills": v.get("skills", []),
            "location": [round(v.get("lat", 0), 3), round(v.get("lng", 0), 3)],
        })
    
    ctx = json.dumps({"open_tasks": task_summary, "available_volunteers": vol_summary}, indent=2)
    
    prompt = f"""You are an expert Disaster Relief Strategist for the ReliefSync platform. 
Analyze this live disaster response data and provide exactly 3 actionable recommendations.

CURRENT STATE:
{ctx}

ANALYSIS REQUIRED:
1. Identify areas with high task demand but low volunteer coverage
2. Flag critical skill gaps between tasks and volunteers  
3. Suggest resource reallocation or priority changes

RESPOND WITH ONLY THIS JSON STRUCTURE (no other text, no markdown):
{{"suggestions":[{{"title":"Short actionable title","description":"2-3 sentence detailed explanation","urgency":"critical|high|medium|low","action":"Specific next step to take"}}],"summary":"One-sentence strategic overview"}}

Remember: Return ONLY valid JSON. No markdown formatting, no code blocks, no extra text."""

    try:
        raw_text = call_gemini(prompt)
        result = extract_json(raw_text)
        
        # Validate structure
        if "suggestions" not in result:
            result = {"suggestions": [{"title": "Analysis Complete", "description": result.get("description", str(result)), "urgency": "medium", "action": "Review results"}], "summary": "Analysis completed"}
        
        return result
    except json.JSONDecodeError as e:
        print(f"JSON parse error from Gemini: {e}")
        print(f"Raw response: {raw_text[:500]}")
        return {
            "suggestions": [{
                "title": "AI Analysis Complete",
                "description": "The AI generated insights but the response format was unexpected. Click refresh to retry for a cleaner result.",
                "urgency": "medium",
                "action": "Click refresh to retry"
            }],
            "summary": "Analysis completed — retry recommended"
        }
    except Exception as e:
        err_str = str(e)
        print(f"Gemini API error: {err_str[:200]}")
        # Handle quota exhaustion gracefully — return algorithmic insights instead of 500
        if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "quota" in err_str.lower():
            print("[INFO] Gemini quota exceeded — falling back to algorithmic insights")
            result = algorithmic_insights(request.tasks, request.volunteers)
            result["quota_warning"] = True
            return result
        raise HTTPException(status_code=500, detail=f"Gemini API error: {err_str[:300]}")

@app.post("/api/ai/volunteer-match")
async def volunteer_ai_match(request: VolunteerMatchRequest):
    vol, tasks = request.volunteer, request.tasks
    if not tasks:
        return {"match_found": False, "message": "No open tasks available right now.", "recommendations": []}
    vol_obj = Volunteer(id=vol.get("id"), name=vol.get("name","V"), skills=vol.get("skills",[]), lat=vol.get("lat",0), lng=vol.get("lng",0), is_available=True)
    scored = []
    for t in tasks:
        t_obj = Task(id=t.get("id"), title=t.get("title",""), desc=t.get("desc",""), priority=t.get("priority","med"), lat=t.get("lat",0), lng=t.get("lng",0), skills_req=t.get("skills_req",[]), status="open")
        s = calculate_match_score(t_obj, vol_obj)
        s["task_desc"] = t.get("desc","")
        scored.append(s)
    scored.sort(key=lambda x: x["score"], reverse=True)
    top = scored[:5]
    if client:
        ctx = json.dumps({"volunteer": {"name": vol.get("name"), "skills": vol.get("skills",[]), "lat": vol.get("lat"), "lng": vol.get("lng")}, "top_tasks": top}, indent=2)
        prompt = f"""You are ReliefSync AI. A volunteer asked "Where should I go to help?"
Data: {ctx}

RESPOND WITH ONLY THIS JSON (no other text, no markdown):
{{"top_recommendation":{{"task_id":"best task id from data","task_title":"task title","match_percentage":85,"reason":"Warm 2-sentence explanation why this is their best match","impact_statement":"Motivating 1-sentence about impact","travel_note":"Brief distance note"}},"alternatives":[{{"task_id":"id","task_title":"title","match_percentage":70,"reason":"Brief 1-sentence"}}],"personalized_message":"Warm greeting using volunteer name acknowledging their skills"}}"""
        try:
            raw_text = call_gemini(prompt)
            ai = extract_json(raw_text)
            return {"match_found": True, "ai_powered": True, "algorithmic_scores": top[:3], **ai}
        except Exception as e:
            print(f"Volunteer match AI error: {e}")
    
    best = top[0] if top else None
    return {
        "match_found": bool(best), "ai_powered": False, "algorithmic_scores": top[:3],
        "top_recommendation": {"task_id": best["task_id"], "task_title": best["task_title"], "match_percentage": int(best["score"]*100), "reason": f"Skills match {int(best['skill_match']*100)}%, {best['distance_km']}km away.", "impact_statement": "Your help will make a real difference.", "travel_note": f"~{best['distance_km']}km away"} if best else None,
        "alternatives": [{"task_id":t["task_id"],"task_title":t["task_title"],"match_percentage":int(t["score"]*100),"reason":f"{int(t['skill_match']*100)}% skill match"} for t in top[1:3]],
        "personalized_message": f"Welcome, {vol.get('name','Volunteer')}! We found tasks matching your skills."
    }

@app.post("/api/auto-assign")
def auto_assign(request: AIRequest):
    tasks = [Task(**t) for t in request.tasks]
    vols = [Volunteer(**v) for v in request.volunteers]
    assignments, used = [], set()
    for task in sorted(tasks, key=lambda t: {"high":0,"med":1,"low":2}.get(t.priority,3)):
        avail = [v for v in vols if v.is_available and v.id not in used]
        if not avail: continue
        scores = sorted([calculate_match_score(task, v) for v in avail], key=lambda x: x["score"], reverse=True)
        if scores and scores[0]["score"] > 0.2:
            b = scores[0]
            assignments.append({"task_id":task.id,"task_title":task.title,"task_priority":task.priority,"volunteer_id":b["volunteer_id"],"volunteer_name":b["volunteer_name"],"score":b["score"],"skill_match":b["skill_match"],"distance_km":b["distance_km"],"matched_skills":b["matched_skills"]})
            used.add(b["volunteer_id"])
    return {"assignments": assignments, "total_tasks": len(tasks), "assigned_count": len(assignments), "unassigned_tasks": len(tasks)-len(assignments)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
