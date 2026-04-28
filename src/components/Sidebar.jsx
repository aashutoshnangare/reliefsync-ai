import { useState } from 'react';
import { Brain, Sparkles, AlertTriangle, MapPin, RefreshCw, ChevronRight, Zap, Clock, CheckCircle2, Cpu, WifiOff, Loader2, TrendingUp } from 'lucide-react';
import axios from 'axios';

export default function Sidebar({ tasks, volunteers, onAddTask, onTaskSelect, selectedTask, onAutoAssign }) {
  const [insights, setInsights] = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [activeTab, setActiveTab] = useState('tasks');

  const fetchInsights = async () => {
    setLoadingAI(true);
    setAiError(null);
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/ai/suggestions`, {
        tasks: tasks.filter(t => t.status === 'open').map(t => ({
          id: t.id, title: t.title, desc: t.desc || '', priority: t.priority,
          lat: t.lat, lng: t.lng, skills_req: t.skills_req || [], status: t.status,
        })),
        volunteers: volunteers.filter(v => v.is_available).map(v => ({
          id: v.id, name: v.name, skills: v.skills || [],
          lat: v.lat, lng: v.lng, is_available: true,
        })),
      });
      setInsights(res.data);
    } catch (err) {
      console.error('AI Insights error:', err);
      const isNetworkError = !err.response;
      const statusCode = err.response?.status;
      const detail = err.response?.data?.detail || '';

      if (isNetworkError) {
        setAiError({
          type: 'offline',
          title: 'Backend Not Running',
          message: 'Cannot reach the FastAPI server. Start it with:',
          command: 'cd server && python main.py',
        });
      } else if (statusCode === 500 && detail.includes('GEMINI_API_KEY')) {
        setAiError({
          type: 'config',
          title: 'API Key Missing',
          message: 'Add your Gemini API key to server/.env:',
          command: 'GEMINI_API_KEY=your_key_here',
        });
      } else {
        setAiError({
          type: 'error',
          title: 'Analysis Failed',
          message: detail || 'Something went wrong. Try again.',
        });
      }
    }
    setLoadingAI(false);
  };

  const openTasks = tasks.filter(t => t.status !== 'done');
  const priorityOrder = { high: 0, med: 1, low: 2 };
  const sortedTasks = [...openTasks].sort((a, b) =>
    (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3)
  );

  const priorityColors = {
    high: { dot: 'bg-red-400', badge: 'priority-high', glow: 'shadow-[0_0_8px_rgba(239,68,68,0.15)]' },
    med: { dot: 'bg-amber-400', badge: 'priority-med', glow: '' },
    low: { dot: 'bg-emerald-400', badge: 'priority-low', glow: '' },
  };

  const statusIcons = {
    open: <Clock size={11} className="text-amber-400" />,
    assigned: <Zap size={11} className="text-blue-400" />,
    done: <CheckCircle2 size={11} className="text-emerald-400" />,
  };

  return (
    <div className="h-full flex flex-col gap-2.5">
      {/* Tab Switcher */}
      <div className="flex gap-1 p-1 bg-white/[0.03] rounded-xl border border-white/[0.05]">
        <button
          onClick={() => setActiveTab('tasks')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
            activeTab === 'tasks'
              ? 'bg-gradient-to-r from-blue-500/15 to-indigo-500/15 text-blue-300 border border-blue-500/10 shadow-inner'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <MapPin size={13} /> Tasks ({openTasks.length})
        </button>
        <button
          onClick={() => { setActiveTab('ai'); if (!insights && !aiError) fetchInsights(); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
            activeTab === 'ai'
              ? 'bg-gradient-to-r from-purple-500/15 to-pink-500/15 text-purple-300 border border-purple-500/10 shadow-inner'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Brain size={13} /> AI Insights
        </button>
      </div>

      {/* Auto-Assign Button */}
      {onAutoAssign && (
        <button
          onClick={onAutoAssign}
          className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600/10 to-blue-600/10 text-cyan-300 text-xs font-semibold border border-cyan-500/15 hover:from-cyan-600/20 hover:to-blue-600/20 hover:border-cyan-500/25 transition-all duration-200 group"
        >
          <Cpu size={13} className="group-hover:animate-spin" style={{ animationDuration: '2s' }} /> 
          AI Auto-Assign All
        </button>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {activeTab === 'tasks' ? (
          sortedTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-4">
                <MapPin size={28} className="text-blue-400" />
              </div>
              <h3 className="text-sm font-bold text-white mb-1">No Active Tasks</h3>
              <p className="text-xs text-slate-500 mb-5 max-w-[200px] leading-relaxed">Create a new task to start coordinating relief efforts</p>
              <button onClick={onAddTask}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all shadow-lg shadow-blue-500/20"
              >Create First Task</button>
            </div>
          ) : (
            sortedTasks.map((task, i) => {
              const colors = priorityColors[task.priority] || priorityColors.low;
              const isActive = selectedTask?.id === task.id;
              return (
                <button key={task.id} onClick={() => onTaskSelect(task)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all duration-200 hover:scale-[1.01] fade-in-up ${
                    isActive
                      ? 'bg-blue-500/8 border-blue-500/25 shadow-lg shadow-blue-500/5'
                      : `glass-card-sm hover:bg-white/[0.03] border-white/[0.04] ${colors.glow}`
                  }`}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex flex-col items-center gap-1">
                      <div className={`w-2.5 h-2.5 rounded-full ${colors.dot} ${task.priority === 'high' ? 'blink-dot' : ''}`} />
                      {task.priority === 'high' && (
                        <div className="w-0.5 h-4 bg-gradient-to-b from-red-400/60 to-transparent rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="text-[13px] font-semibold text-white truncate">{task.title}</h4>
                        <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md flex-shrink-0 ${colors.badge}`}>{task.priority}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mb-2 leading-relaxed">{task.desc}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-1 flex-wrap">
                          {(task.skills_req || []).slice(0, 3).map(skill => (
                            <span key={skill} className="text-[8px] px-1.5 py-0.5 rounded-md bg-white/[0.04] text-slate-500 border border-white/[0.04] font-medium">{skill}</span>
                          ))}
                          {(task.skills_req || []).length > 3 && (
                            <span className="text-[8px] px-1 text-slate-600">+{task.skills_req.length - 3}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {statusIcons[task.status]}
                          <span className="text-[9px] text-slate-600 capitalize font-medium">{task.status}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )
        ) : (
          <div className="space-y-3">
            {/* AI Header Card */}
            <div className="glass-card-elevated p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 via-fuchsia-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/25 gradient-shift">
                    <Sparkles size={16} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Gemini Analysis</h3>
                    <p className="text-[9px] text-slate-600 font-medium tracking-wider uppercase">
                      {insights?.source === 'algorithmic' ? 'Algorithmic Fallback' : 'Powered by Gemini 2.0 Flash'}
                    </p>
                  </div>
                </div>
                <button onClick={fetchInsights} disabled={loadingAI}
                  className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.05] transition-all duration-200 disabled:opacity-40 group"
                >
                  <RefreshCw size={13} className={`text-slate-400 group-hover:text-white transition-colors ${loadingAI ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                AI analyzes task clusters, volunteer distribution, and priority gaps to suggest optimal resource allocation.
              </p>
            </div>

            {/* Quota warning */}
            {!loadingAI && insights?.quota_warning && (
              <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-amber-500/5 border border-amber-500/15 fade-in-up">
                <TrendingUp size={12} className="text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-300/80 leading-relaxed">
                  Gemini quota reached for today — showing algorithmic insights. Resets after 24h.
                </p>
              </div>
            )}

            {/* Loading State */}
            {loadingAI && (
              <div className="space-y-2.5">
                {[1, 2, 3].map(i => (
                  <div key={i} className="glass-card-sm p-4" style={{ animationDelay: `${i * 100}ms` }}>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg skeleton flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 skeleton w-3/4" />
                        <div className="h-3 skeleton w-full" />
                        <div className="h-3 skeleton w-2/3" />
                      </div>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-center gap-2 py-3 text-xs text-purple-400">
                  <Loader2 size={12} className="animate-spin" />
                  <span className="font-medium">Gemini is analyzing your data...</span>
                </div>
              </div>
            )}

            {/* Error State */}
            {!loadingAI && aiError && (
              <div className="glass-card-sm p-5 ai-insight-card">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg flex-shrink-0 ${
                    aiError.type === 'offline' ? 'bg-amber-500/10' : 'bg-red-500/10'
                  }`}>
                    <WifiOff size={16} className={aiError.type === 'offline' ? 'text-amber-400' : 'text-red-400'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-white mb-1">{aiError.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed mb-2">{aiError.message}</p>
                    {aiError.command && (
                      <code className="block text-[10px] font-mono px-3 py-2 rounded-lg bg-black/30 text-cyan-300 border border-white/[0.05] overflow-x-auto">
                        {aiError.command}
                      </code>
                    )}
                    <button
                      onClick={fetchInsights}
                      className="flex items-center gap-1.5 mt-3 text-[11px] text-purple-400 font-semibold hover:text-purple-300 transition-colors"
                    >
                      <RefreshCw size={10} /> Try Again
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Success State — Insights */}
            {!loadingAI && !aiError && insights && (
              <>
                {/* Summary bar */}
                {insights.summary && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-purple-500/5 border border-purple-500/10">
                    <TrendingUp size={12} className="text-purple-400 flex-shrink-0" />
                    <p className="text-[10px] text-purple-300/80 font-medium leading-relaxed">{insights.summary}</p>
                  </div>
                )}

                {(insights.suggestions || []).map((item, i) => (
                  <div key={i} className="glass-card-sm p-4 hover:bg-white/[0.02] transition-all duration-200 cursor-default ai-insight-card slide-in"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 p-2 rounded-lg flex-shrink-0 ${
                        item.urgency === 'high' || item.urgency === 'critical' ? 'bg-red-500/10'
                          : item.urgency === 'medium' ? 'bg-amber-500/10' : 'bg-blue-500/10'
                      }`}>
                        {item.urgency === 'high' || item.urgency === 'critical' ? (
                          <AlertTriangle size={14} className="text-red-400" />
                        ) : item.urgency === 'medium' ? (
                          <Zap size={14} className="text-amber-400" />
                        ) : (
                          <TrendingUp size={14} className="text-blue-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-[13px] font-semibold text-white">{item.title}</h4>
                          <span className={`text-[7px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                            item.urgency === 'critical' ? 'bg-red-500/15 text-red-300 border border-red-500/20'
                              : item.urgency === 'high' ? 'bg-red-500/10 text-red-400 border border-red-500/15'
                              : item.urgency === 'medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/15'
                              : 'bg-blue-500/10 text-blue-400 border border-blue-500/15'
                          }`}>{item.urgency}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{item.description}</p>
                        {item.action && (
                          <button className="flex items-center gap-1 mt-2.5 text-[10px] text-blue-400 font-semibold hover:text-blue-300 transition-colors group">
                            {item.action} <ChevronRight size={10} className="group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}

            {/* Empty state */}
            {!loadingAI && !aiError && !insights && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-purple-500/8 flex items-center justify-center mb-4 ring-1 ring-purple-500/10">
                  <Brain size={24} className="text-purple-500/60" />
                </div>
                <p className="text-xs text-slate-600 font-medium">Click refresh to generate AI insights</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
