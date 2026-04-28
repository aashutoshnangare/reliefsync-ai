import { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import Navbar from './Navbar';
import VolunteerAIMatch from './VolunteerAIMatch';
import {
  User, MapPin, CheckCircle2, Clock, XCircle, Zap, Shield,
  ToggleLeft, ToggleRight, Plus, Loader2, Wrench, Sparkles, AlertCircle
} from 'lucide-react';

const SKILL_OPTIONS = [
  'Medical', 'Search & Rescue', 'Logistics', 'Communication',
  'Engineering', 'First Aid', 'Water Purification', 'Shelter',
  'Food Distribution', 'Counseling', 'Transport', 'Translation',
];

export default function VolunteerPortal() {
  const [volunteers, setVolunteers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [showRegister, setShowRegister] = useState(false);
  const [selectedVol, setSelectedVol] = useState(null);
  const [registerForm, setRegisterForm] = useState({
    name: '', skills: [], lat: '28.6200', lng: '77.2100',
  });
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState(null);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  useEffect(() => {
    const unsubVols = onSnapshot(
      collection(db, 'volunteers'),
      (snap) => {
        setVolunteers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => {
        console.error('Firestore volunteers listener error:', error);
      }
    );
    const unsubTasks = onSnapshot(
      collection(db, 'tasks'),
      (snap) => {
        setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => {
        console.error('Firestore tasks listener error:', error);
      }
    );
    return () => { unsubVols(); unsubTasks(); };
  }, []);

  const toggleAvailability = async (vol) => {
    try {
      await updateDoc(doc(db, 'volunteers', vol.id), { is_available: !vol.is_available });
    } catch (err) {
      console.error('Toggle availability error:', err);
      alert('Failed to update availability. Check Firestore rules.');
    }
  };

  const toggleSkill = (skill) => {
    setRegisterForm(prev => ({
      ...prev,
      skills: prev.skills.includes(skill) ? prev.skills.filter(s => s !== skill) : [...prev.skills, skill],
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!registerForm.name.trim()) return;
    setRegistering(true);
    setRegisterError(null);
    setRegisterSuccess(false);
    try {
      const docRef = await addDoc(collection(db, 'volunteers'), {
        name: registerForm.name,
        skills: registerForm.skills,
        lat: parseFloat(registerForm.lat),
        lng: parseFloat(registerForm.lng),
        is_available: true,
        current_task: null,
        registered_at: serverTimestamp(),
      });
      console.log('Volunteer registered with ID:', docRef.id);
      setRegisterSuccess(true);
      setTimeout(() => {
        setShowRegister(false);
        setRegisterSuccess(false);
        setRegisterForm({ name: '', skills: [], lat: '28.6200', lng: '77.2100' });
      }, 1500);
    } catch (err) {
      console.error('Registration error:', err);
      const msg = err.code === 'permission-denied'
        ? 'Firestore permission denied. Please update your Firestore security rules to allow writes.'
        : `Registration failed: ${err.message}`;
      setRegisterError(msg);
    }
    setRegistering(false);
  };

  const handleAcceptTask = async (volId, taskId) => {
    try {
      await updateDoc(doc(db, 'volunteers', volId), { current_task: taskId, is_available: false });
      await updateDoc(doc(db, 'tasks', taskId), { status: 'assigned', assigned_to: [volId] });
    } catch (err) {
      console.error('Accept error:', err);
      alert('Failed to accept task. Check Firestore rules.');
    }
  };

  const getAssignedTask = (vol) => vol.current_task ? tasks.find(t => t.id === vol.current_task) : null;

  const getAvatarGradient = (name) => {
    const gradients = [
      'from-blue-500 to-indigo-600',
      'from-purple-500 to-pink-600',
      'from-cyan-500 to-blue-600',
      'from-emerald-500 to-teal-600',
      'from-orange-500 to-red-600',
      'from-violet-500 to-purple-600',
      'from-rose-500 to-pink-600',
      'from-sky-500 to-indigo-600',
    ];
    const idx = (name || '').charCodeAt(0) % gradients.length;
    return gradients[idx];
  };

  return (
    <div className="h-screen flex flex-col bg-[#060a14] overflow-hidden">
      <Navbar />
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <Shield size={20} className="text-white" />
                </div>
                Volunteer Portal
              </h1>
              <p className="text-sm text-slate-500 mt-1 ml-[52px]">Register, find your best match, and respond to relief tasks</p>
            </div>
            <button onClick={() => { setShowRegister(!showRegister); setRegisterError(null); setRegisterSuccess(false); }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all duration-200 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus size={16} /> Register Volunteer
            </button>
          </div>

          {/* Registration Form */}
          {showRegister && (
            <div className="glass-card-elevated p-6 mb-6 fade-in-up">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                <User size={18} className="text-blue-400" /> New Volunteer Registration
              </h3>

              {/* Error Message */}
              {registerError && (
                <div className="flex items-start gap-3 p-4 mb-4 rounded-xl bg-red-500/8 border border-red-500/15 fade-in-up">
                  <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-red-300 font-medium">{registerError}</p>
                    {registerError.includes('security rules') && (
                      <div className="mt-2">
                        <p className="text-xs text-slate-400 mb-1">Go to Firebase Console → Firestore → Rules, and set:</p>
                        <code className="block text-[10px] font-mono px-3 py-2 rounded-lg bg-black/30 text-cyan-300 border border-white/[0.05]">
                          {`rules_version = '2'; service cloud.firestore { match /databases/{database}/documents { match /{document=**} { allow read, write: if true; } } }`}
                        </code>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Success Message */}
              {registerSuccess && (
                <div className="flex items-center gap-3 p-4 mb-4 rounded-xl bg-green-500/8 border border-green-500/15 fade-in-up">
                  <CheckCircle2 size={16} className="text-green-400" />
                  <p className="text-sm text-green-300 font-medium">Volunteer registered successfully!</p>
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Name</label>
                    <input type="text" value={registerForm.name} onChange={e => setRegisterForm({...registerForm, name: e.target.value})} placeholder="Full name" required
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white text-sm focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all placeholder:text-slate-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Latitude</label>
                    <input type="number" step="any" value={registerForm.lat} onChange={e => setRegisterForm({...registerForm, lat: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white text-sm focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Longitude</label>
                    <input type="number" step="any" value={registerForm.lng} onChange={e => setRegisterForm({...registerForm, lng: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white text-sm focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">Skills</label>
                  <div className="flex flex-wrap gap-2">
                    {SKILL_OPTIONS.map(skill => (
                      <button key={skill} type="button" onClick={() => toggleSkill(skill)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                          registerForm.skills.includes(skill) ? 'bg-blue-500/15 text-blue-300 border border-blue-500/25 shadow-sm shadow-blue-500/10' : 'bg-white/[0.03] text-slate-500 border border-white/[0.05] hover:bg-white/[0.06] hover:text-slate-300'
                        }`}
                      >{skill}</button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="submit" disabled={registering || registerSuccess}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-blue-500/15"
                  >
                    {registering ? <Loader2 size={14} className="animate-spin" /> : registerSuccess ? <CheckCircle2 size={14} /> : <Plus size={14} />}
                    {registering ? 'Registering...' : registerSuccess ? 'Registered!' : 'Register'}
                  </button>
                  <button type="button" onClick={() => setShowRegister(false)}
                    className="px-6 py-2.5 rounded-xl bg-white/[0.04] text-slate-400 text-sm font-medium hover:bg-white/[0.07] transition-all border border-white/[0.06]"
                  >Cancel</button>
                </div>
              </form>
            </div>
          )}

          {/* Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Volunteer List */}
            <div className="lg:col-span-3">
              {volunteers.length === 0 ? (
                <div className="glass-card-elevated flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-20 h-20 rounded-2xl bg-blue-500/8 flex items-center justify-center mb-4 ring-1 ring-blue-500/10">
                    <User size={36} className="text-blue-400/60" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">No Volunteers Yet</h3>
                  <p className="text-sm text-slate-500 mb-6 max-w-md">Register as a volunteer to start receiving AI-powered task assignments.</p>
                  <button onClick={() => setShowRegister(true)}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all shadow-lg shadow-blue-500/20"
                  >Be the First Volunteer</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {volunteers.map((vol, i) => {
                    const assignedTask = getAssignedTask(vol);
                    const isSelected = selectedVol?.id === vol.id;
                    const gradient = getAvatarGradient(vol.name);
                    return (
                      <div key={vol.id}
                        className={`glass-card p-5 transition-all duration-200 fade-in-up cursor-pointer group ${
                          isSelected ? 'ring-1 ring-purple-500/30 bg-purple-500/[0.03] shadow-lg shadow-purple-500/5' : 'hover:bg-white/[0.02]'
                        }`}
                        style={{ animationDelay: `${i * 60}ms` }}
                        onClick={() => setSelectedVol(isSelected ? null : vol)}
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold text-base shadow-lg`}>
                              {vol.name?.[0]?.toUpperCase()}
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-white">{vol.name}</h3>
                              <div className="flex items-center gap-1 mt-0.5">
                                <MapPin size={9} className="text-slate-600" />
                                <span className="text-[9px] text-slate-600 clock-display">{vol.lat?.toFixed(3)}, {vol.lng?.toFixed(3)}</span>
                              </div>
                            </div>
                          </div>
                          <button onClick={(e) => { e.stopPropagation(); toggleAvailability(vol); }}
                            className="transition-transform hover:scale-110 active:scale-95"
                          >
                            {vol.is_available ? <ToggleRight size={28} className="text-green-400" /> : <ToggleLeft size={28} className="text-slate-600" />}
                          </button>
                        </div>
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold mb-3 ${
                          vol.is_available ? 'bg-green-500/8 text-green-300 border border-green-500/15' : 'bg-slate-500/8 text-slate-500 border border-slate-500/15'
                        }`}>
                          {vol.is_available ? <><CheckCircle2 size={10} /> Available</> : <><XCircle size={10} /> Unavailable</>}
                        </div>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {(vol.skills || []).map(skill => (
                            <span key={skill} className="text-[9px] px-2 py-0.5 rounded-md bg-purple-500/8 text-purple-400/80 border border-purple-500/10 flex items-center gap-1 font-medium">
                              <Wrench size={7} />{skill}
                            </span>
                          ))}
                        </div>
                        {assignedTask ? (
                          <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/10">
                            <div className="flex items-center gap-2 mb-1">
                              <Zap size={11} className="text-blue-400" />
                              <span className="text-[9px] font-bold text-blue-300 uppercase tracking-wider">Assigned Task</span>
                            </div>
                            <p className="text-xs text-white font-medium">{assignedTask.title}</p>
                          </div>
                        ) : (
                          <div className="p-3 rounded-xl bg-white/[0.015] border border-white/[0.04] flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Clock size={11} className="text-slate-600" />
                              <span className="text-[10px] text-slate-600 font-medium">Awaiting assignment</span>
                            </div>
                            {isSelected && <Sparkles size={11} className="text-purple-400" />}
                          </div>
                        )}
                        {isSelected && (
                          <div className="mt-3 pt-3 border-t border-white/[0.04] flex items-center gap-2 text-[9px] text-purple-400 font-medium">
                            <Sparkles size={9} /> AI Match panel open
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* AI Match Panel */}
            <div className="lg:col-span-2">
              <div className="sticky top-0">
                {selectedVol ? (
                  <div>
                    <div className="flex items-center gap-2 mb-3 px-1">
                      <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                        <Sparkles size={11} className="text-white" />
                      </div>
                      <h3 className="text-sm font-bold text-white">AI Match — {selectedVol.name}</h3>
                    </div>
                    <VolunteerAIMatch
                      volunteer={selectedVol}
                      tasks={tasks}
                      onAcceptTask={handleAcceptTask}
                    />
                  </div>
                ) : (
                  <div className="glass-card-elevated p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-purple-500/8 flex items-center justify-center ring-1 ring-purple-500/10">
                      <Sparkles size={28} className="text-purple-400/50" />
                    </div>
                    <h3 className="text-sm font-bold text-white mb-1">Select a Volunteer</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">Click on a volunteer card to find their best task match using AI</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
