import { useState } from 'react';
import { Cpu, Zap, CheckCircle2, AlertTriangle, Users, Loader2, ArrowRight, MapPin, Target } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function AutoAssignPanel({ tasks, volunteers, onClose }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  const openTasks = tasks.filter(t => t.status === 'open');
  const availVols = volunteers.filter(v => v.is_available);

  const runAutoAssign = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/auto-assign`, {
        tasks: openTasks.map(t => ({ id: t.id, title: t.title, desc: t.desc, priority: t.priority, lat: t.lat, lng: t.lng, skills_req: t.skills_req || [], status: t.status })),
        volunteers: availVols.map(v => ({ id: v.id, name: v.name, skills: v.skills || [], lat: v.lat, lng: v.lng, is_available: true })),
      });
      setResults(res.data);
    } catch (err) {
      console.error('Auto-assign error:', err);
      setResults({ error: 'Failed to reach backend. Is the server running?' });
    }
    setLoading(false);
  };

  const applyAssignments = async () => {
    if (!results?.assignments) return;
    setApplying(true);
    try {
      for (const a of results.assignments) {
        await updateDoc(doc(db, 'tasks', a.task_id), { status: 'assigned', assigned_to: [a.volunteer_id] });
        await updateDoc(doc(db, 'volunteers', a.volunteer_id), { current_task: a.task_id, is_available: false });
      }
      setApplied(true);
    } catch (err) {
      console.error('Apply error:', err);
    }
    setApplying(false);
  };

  const prioColors = {
    high: 'text-red-400 bg-red-500/10 border-red-500/20',
    med: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    low: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl glass-card p-6 fade-in-up shadow-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Cpu size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">AI Auto-Assign</h2>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Smart task-volunteer matching</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/5 text-slate-400 text-sm">✕</button>
        </div>

        {/* Stats */}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 p-3 rounded-xl bg-orange-500/5 border border-orange-500/10 text-center">
            <p className="text-lg font-bold text-orange-300">{openTasks.length}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Open Tasks</p>
          </div>
          <div className="flex-1 p-3 rounded-xl bg-blue-500/5 border border-blue-500/10 text-center">
            <p className="text-lg font-bold text-blue-300">{availVols.length}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Available</p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-3 mb-4">
          {!results && !loading && (
            <div className="text-center py-6">
              <p className="text-sm text-slate-400 mb-4">The algorithm will match volunteers to tasks based on skills, proximity, and priority.</p>
              <button onClick={runAutoAssign} disabled={openTasks.length === 0 || availVols.length === 0}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-semibold text-sm hover:from-cyan-500 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-40"
              >
                <Cpu size={16} /> Run Matching Algorithm
              </button>
            </div>
          )}

          {loading && (
            <div className="text-center py-8">
              <Loader2 size={28} className="text-cyan-400 animate-spin mx-auto mb-3" />
              <p className="text-sm text-white font-medium">Computing optimal assignments...</p>
            </div>
          )}

          {results?.error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
              <AlertTriangle size={20} className="text-red-400 mx-auto mb-2" />
              <p className="text-sm text-red-300">{results.error}</p>
            </div>
          )}

          {results?.assignments && (
            <>
              <div className="p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/10 flex items-center justify-between">
                <span className="text-xs text-slate-400">Matched <strong className="text-white">{results.assigned_count}</strong> of {results.total_tasks} tasks</span>
                {results.unassigned_tasks > 0 && (
                  <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    {results.unassigned_tasks} unmatched
                  </span>
                )}
              </div>
              {results.assignments.map((a, i) => (
                <div key={i} className="glass-card-sm p-4 slide-in" style={{ animationDelay: `${i * 80}ms` }}>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {a.volunteer_name?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-white truncate">{a.volunteer_name}</span>
                        <ArrowRight size={12} className="text-slate-600" />
                        <span className="text-sm font-semibold text-blue-300 truncate">{a.task_title}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${prioColors[a.task_priority] || prioColors.med}`}>{a.task_priority}</span>
                        <span className="text-[10px] text-slate-500"><MapPin size={9} className="inline" /> {a.distance_km}km</span>
                        <span className="text-[10px] text-slate-500"><Target size={9} className="inline" /> {Math.round(a.score * 100)}% match</span>
                      </div>
                      {a.matched_skills?.length > 0 && (
                        <div className="flex gap-1 mt-1.5 flex-wrap">
                          {a.matched_skills.map(s => (
                            <span key={s} className="text-[9px] px-1.5 py-0.5 rounded bg-green-500/10 text-green-300 border border-green-500/20">{s}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Apply Button */}
        {results?.assignments?.length > 0 && !applied && (
          <button onClick={applyAssignments} disabled={applying}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold text-sm hover:from-green-500 hover:to-emerald-500 transition-all shadow-lg shadow-green-500/20 disabled:opacity-50"
          >
            {applying ? <><Loader2 size={16} className="animate-spin" /> Applying...</> : <><CheckCircle2 size={16} /> Apply All Assignments</>}
          </button>
        )}
        {applied && (
          <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-300 font-semibold text-sm">
            <CheckCircle2 size={16} /> All assignments applied!
          </div>
        )}
      </div>
    </div>
  );
}
