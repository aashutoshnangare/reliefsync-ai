import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { X, MapPin, AlertTriangle, Zap, Leaf, Plus, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

const SKILL_OPTIONS = [
  'Medical', 'Search & Rescue', 'Logistics', 'Communication',
  'Engineering', 'First Aid', 'Water Purification', 'Shelter',
  'Food Distribution', 'Counseling', 'Transport', 'Translation',
];

export default function AddTaskModal({ onClose, mapCenter }) {
  const [form, setForm] = useState({
    title: '',
    desc: '',
    priority: 'med',
    lat: mapCenter[0]?.toFixed(4) || '28.6139',
    lng: mapCenter[1]?.toFixed(4) || '77.2090',
    skills_req: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const toggleSkill = (skill) => {
    setForm(prev => ({
      ...prev,
      skills_req: prev.skills_req.includes(skill)
        ? prev.skills_req.filter(s => s !== skill)
        : [...prev.skills_req, skill],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const docRef = await addDoc(collection(db, 'tasks'), {
        title: form.title,
        desc: form.desc,
        priority: form.priority,
        lat: parseFloat(form.lat),
        lng: parseFloat(form.lng),
        skills_req: form.skills_req,
        status: 'open',
        assigned_to: [],
        created_at: serverTimestamp(),
      });
      console.log('Task created with ID:', docRef.id);
      onClose();
    } catch (err) {
      console.error('Error adding task:', err);
      const msg = err.code === 'permission-denied'
        ? 'Firestore permission denied. Update your Firestore security rules to allow writes.'
        : `Failed to create task: ${err.message}`;
      setError(msg);
    }
    setLoading(false);
  };

  const priorityOptions = [
    { value: 'high', label: 'Critical', icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30', activeBg: 'bg-red-500/20' },
    { value: 'med', label: 'Medium', icon: Zap, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', activeBg: 'bg-amber-500/20' },
    { value: 'low', label: 'Low', icon: Leaf, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', activeBg: 'bg-emerald-500/20' },
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg glass-card-elevated p-6 fade-in-up shadow-2xl shadow-black/50">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Plus size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">New Relief Task</h2>
              <p className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">Create a task for volunteer assignment</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/[0.05] transition-colors"
          >
            <X size={18} className="text-slate-400" />
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 p-4 mb-4 rounded-xl bg-red-500/8 border border-red-500/15 fade-in-up">
            <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm text-red-300 font-medium">{error}</p>
              {error.includes('security rules') && (
                <p className="text-xs text-slate-500 mt-1">Go to Firebase Console → Firestore Database → Rules, and allow read/write access.</p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Task Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Emergency Medical Camp Setup"
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Description
            </label>
            <textarea
              value={form.desc}
              onChange={(e) => setForm({ ...form, desc: e.target.value })}
              placeholder="Describe the task requirements..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all resize-none"
            />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">
              Priority Level
            </label>
            <div className="grid grid-cols-3 gap-2">
              {priorityOptions.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, priority: opt.value })}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${
                    form.priority === opt.value
                      ? `${opt.activeBg} ${opt.bg} scale-[1.02]`
                      : 'bg-white/[0.03] border-white/[0.06] text-slate-500 hover:bg-white/[0.05]'
                  }`}
                >
                  <opt.icon size={14} className={form.priority === opt.value ? opt.color : ''} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              <MapPin size={10} className="inline mr-1" />
              Coordinates
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: e.target.value })}
                placeholder="Latitude"
                className="px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white text-sm focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all"
              />
              <input
                type="number"
                step="any"
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: e.target.value })}
                placeholder="Longitude"
                className="px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white text-sm focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all"
              />
            </div>
          </div>

          {/* Skills */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">
              Required Skills
            </label>
            <div className="flex flex-wrap gap-2">
              {SKILL_OPTIONS.map(skill => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                    form.skills_req.includes(skill)
                      ? 'bg-blue-500/15 text-blue-300 border border-blue-500/25 shadow-sm shadow-blue-500/10'
                      : 'bg-white/[0.03] text-slate-500 border border-white/[0.05] hover:bg-white/[0.06]'
                  }`}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !form.title.trim()}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm hover:from-blue-500 hover:to-indigo-500 transition-all duration-200 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus size={16} />
                Create Task
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
