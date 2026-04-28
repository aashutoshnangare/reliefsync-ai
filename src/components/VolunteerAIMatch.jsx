import { useState } from 'react';
import { Sparkles, MapPin, Target, Navigation, ChevronRight, Loader2, Star, Zap, CheckCircle2, ArrowRight, Brain, Clock } from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function VolunteerAIMatch({ volunteer, tasks, onAcceptTask }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState(null);

  const findMatch = async () => {
    setLoading(true);
    setResult(null);
    try {
      const openTasks = tasks.filter(t => t.status === 'open');
      const res = await axios.post(`${API}/api/ai/volunteer-match`, {
        volunteer: { id: volunteer.id, name: volunteer.name, skills: volunteer.skills || [], lat: volunteer.lat, lng: volunteer.lng, is_available: volunteer.is_available },
        tasks: openTasks,
      });
      setResult(res.data);
    } catch (err) {
      console.error('Match error:', err);
      setResult({ match_found: false, message: 'Could not reach AI service. Is the backend running?' });
    }
    setLoading(false);
  };

  const handleAccept = (taskId) => {
    setAccepted(taskId);
    if (onAcceptTask) onAcceptTask(volunteer.id, taskId);
  };

  if (!volunteer) return null;

  const openCount = tasks.filter(t => t.status === 'open').length;

  return (
    <div className="space-y-4">
      {/* Match Trigger Card */}
      {!result && !loading && (
        <div className="glass-card p-6 text-center fade-in-up">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
            <Brain size={28} className="text-white" />
          </div>
          <h3 className="text-lg font-bold text-white mb-1">Find Your Best Match</h3>
          <p className="text-sm text-slate-400 mb-1">
            Hi <span className="text-blue-300 font-semibold">{volunteer.name}</span>! Let AI find the perfect task for your skills.
          </p>
          <p className="text-xs text-slate-500 mb-5">
            {openCount} open tasks • {(volunteer.skills || []).length} skills registered
          </p>
          <button
            onClick={findMatch}
            disabled={openCount === 0}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold text-sm hover:from-purple-500 hover:to-pink-500 transition-all shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Sparkles size={16} />
            {openCount === 0 ? 'No Open Tasks' : 'Find My Match'}
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="glass-card p-8 text-center fade-in-up">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-purple-500/20" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-purple-500 animate-spin" />
            <div className="absolute inset-2 rounded-full bg-purple-500/10 flex items-center justify-center">
              <Brain size={20} className="text-purple-400" />
            </div>
          </div>
          <h3 className="text-sm font-bold text-white mb-1">AI is analyzing...</h3>
          <p className="text-xs text-slate-500">Matching your skills against {tasks.filter(t => t.status === 'open').length} open tasks</p>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="space-y-3 fade-in-up">
          {/* Personalized Message */}
          {result.personalized_message && (
            <div className="glass-card-sm p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Sparkles size={14} className="text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-300 leading-relaxed">{result.personalized_message}</p>
                  {result.ai_powered && (
                    <span className="inline-flex items-center gap-1 mt-1.5 text-[9px] font-bold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
                      <Sparkles size={8} /> Gemini AI
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Top Recommendation */}
          {result.top_recommendation && (
            <div className={`glass-card p-5 border-l-4 ${accepted === result.top_recommendation.task_id ? 'border-l-green-500' : 'border-l-purple-500'} transition-all`}>
              <div className="flex items-center gap-2 mb-3">
                <Star size={14} className="text-amber-400" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Best Match</span>
                <span className="ml-auto text-xs font-bold text-white bg-purple-500/20 px-2.5 py-0.5 rounded-lg border border-purple-500/30">
                  {result.top_recommendation.match_percentage}% match
                </span>
              </div>
              <h4 className="text-base font-bold text-white mb-2">{result.top_recommendation.task_title}</h4>
              <p className="text-sm text-slate-400 leading-relaxed mb-3">{result.top_recommendation.reason}</p>
              
              {result.top_recommendation.impact_statement && (
                <div className="flex items-start gap-2 mb-3 p-2.5 rounded-lg bg-green-500/5 border border-green-500/10">
                  <Target size={13} className="text-green-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-green-300">{result.top_recommendation.impact_statement}</p>
                </div>
              )}
              
              {result.top_recommendation.travel_note && (
                <div className="flex items-center gap-2 mb-4 text-xs text-slate-500">
                  <Navigation size={11} />
                  <span>{result.top_recommendation.travel_note}</span>
                </div>
              )}

              {accepted === result.top_recommendation.task_id ? (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-300 text-sm font-semibold">
                  <CheckCircle2 size={16} />
                  Accepted — You're on your way!
                </div>
              ) : (
                <button
                  onClick={() => handleAccept(result.top_recommendation.task_id)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold hover:from-green-500 hover:to-emerald-500 transition-all shadow-lg shadow-green-500/20 hover:shadow-green-500/35 hover:scale-[1.01] active:scale-[0.99]"
                >
                  <Zap size={15} />
                  I'll Go — Accept This Task
                </button>
              )}
            </div>
          )}

          {/* Alternatives */}
          {(result.alternatives || []).length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">Other Options</p>
              {result.alternatives.map((alt, i) => (
                <div key={i} className="glass-card-sm p-3 hover:bg-white/5 transition-all cursor-pointer group" onClick={() => handleAccept(alt.task_id)}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h5 className="text-sm font-semibold text-white truncate">{alt.task_title}</h5>
                        <span className="text-[10px] font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded">{alt.match_percentage}%</span>
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-1">{alt.reason}</p>
                    </div>
                    {accepted === alt.task_id ? (
                      <CheckCircle2 size={16} className="text-green-400 ml-2" />
                    ) : (
                      <ArrowRight size={14} className="text-slate-600 group-hover:text-blue-400 transition-colors ml-2" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Retry */}
          <button onClick={findMatch} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 text-slate-400 text-xs font-medium hover:bg-white/10 hover:text-white transition-all border border-white/5">
            <Sparkles size={12} />
            Re-analyze Matches
          </button>

          {!result.match_found && (
            <div className="glass-card p-6 text-center">
              <Clock size={28} className="text-slate-600 mx-auto mb-3" />
              <h4 className="text-sm font-bold text-white mb-1">No Matches Right Now</h4>
              <p className="text-xs text-slate-500">{result.message || 'Check back soon as new tasks are posted.'}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
