import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Shield, Plus, Radio, Users, Map, Clock } from 'lucide-react';

function LiveClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = time.getHours().toString().padStart(2, '0');
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const seconds = time.getSeconds().toString().padStart(2, '0');
  const dateStr = time.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
      <Clock size={14} className="text-slate-400" />
      <div className="flex flex-col items-end">
        <span className="clock-display text-sm font-semibold text-white leading-none">
          {hours}<span className="clock-colon text-blue-400">:</span>{minutes}<span className="clock-colon text-blue-400">:</span><span className="text-slate-400 text-xs">{seconds}</span>
        </span>
        <span className="text-[9px] text-slate-500 font-medium tracking-wider uppercase mt-0.5">
          {dateStr}
        </span>
      </div>
    </div>
  );
}

export default function Navbar({ onAddTask }) {
  const location = useLocation();
  const isDashboard = location.pathname === '/';

  return (
    <nav className="flex items-center justify-between px-5 py-3 border-b border-white/[0.04] bg-[#060a14]/80 backdrop-blur-xl relative z-50">
      {/* Subtle top glow line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-[1px] bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />

      {/* Brand */}
      <Link to="/" className="flex items-center gap-3 group">
        <div className="relative">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:shadow-blue-500/40 transition-all duration-300 group-hover:scale-105">
            <Shield size={20} className="text-white" />
          </div>
          <div className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#060a14]">
            <div className="w-full h-full bg-green-400 rounded-full blink-dot" />
          </div>
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">
            Relief<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">Sync</span>{' '}
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-300 border border-purple-500/20">
              AI
            </span>
          </h1>
          <p className="text-[9px] text-slate-500 font-medium tracking-[0.15em] uppercase -mt-0.5">
            Disaster Response Platform
          </p>
        </div>
      </Link>

      {/* Center Nav */}
      <div className="hidden md:flex items-center gap-1 bg-white/[0.03] rounded-xl p-1 border border-white/[0.05]">
        <Link
          to="/"
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            isDashboard
              ? 'bg-gradient-to-r from-blue-500/15 to-indigo-500/15 text-blue-300 shadow-inner border border-blue-500/10'
              : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
          }`}
        >
          <Map size={15} />
          Command Center
        </Link>
        <Link
          to="/volunteer"
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            !isDashboard
              ? 'bg-gradient-to-r from-blue-500/15 to-indigo-500/15 text-blue-300 shadow-inner border border-blue-500/10'
              : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
          }`}
        >
          <Users size={15} />
          Volunteer Portal
        </Link>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        <LiveClock />

        <div className="nav-separator" />

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/8 border border-green-500/15">
          <div className="relative">
            <div className="w-2 h-2 bg-green-400 rounded-full" />
            <div className="absolute inset-0 w-2 h-2 bg-green-400 rounded-full blink-dot" />
          </div>
          <span className="text-[10px] font-bold text-green-300 tracking-wider uppercase">LIVE</span>
        </div>

        {isDashboard && (
          <button
            onClick={onAddTask}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all duration-200 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus size={16} />
            New Task
          </button>
        )}
      </div>
    </nav>
  );
}
