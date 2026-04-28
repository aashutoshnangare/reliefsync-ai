import { useState, useEffect } from 'react';
import { AlertTriangle, Users, CheckCircle2, Clock, Activity, TrendingUp } from 'lucide-react';

export default function StatsBar({ tasks, volunteers }) {
  const openTasks = tasks.filter(t => t.status === 'open').length;
  const assignedTasks = tasks.filter(t => t.status === 'assigned').length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const availableVols = volunteers.filter(v => v.is_available).length;
  const highPriority = tasks.filter(t => t.priority === 'high' && t.status !== 'done').length;
  const totalActive = openTasks + assignedTasks;
  const responseRate = tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0;

  const stats = [
    {
      label: 'Critical',
      value: highPriority,
      icon: AlertTriangle,
      color: 'text-red-400',
      bg: 'bg-red-500/8',
      border: 'border-red-500/15',
      glow: highPriority > 0 ? 'shadow-[0_0_20px_rgba(239,68,68,0.08)]' : '',
      accent: 'from-red-500 to-orange-500',
      pulse: highPriority > 0,
    },
    {
      label: 'Open',
      value: openTasks,
      icon: Clock,
      color: 'text-amber-400',
      bg: 'bg-amber-500/8',
      border: 'border-amber-500/15',
      accent: 'from-amber-500 to-yellow-500',
    },
    {
      label: 'In Progress',
      value: assignedTasks,
      icon: Activity,
      color: 'text-blue-400',
      bg: 'bg-blue-500/8',
      border: 'border-blue-500/15',
      accent: 'from-blue-500 to-indigo-500',
    },
    {
      label: 'Volunteers',
      value: `${availableVols}/${volunteers.length}`,
      subtitle: 'Available',
      icon: Users,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/8',
      border: 'border-emerald-500/15',
      accent: 'from-emerald-500 to-green-500',
    },
  ];

  return (
    <div className="flex items-center gap-2.5 px-5 py-2 overflow-x-auto">
      {stats.map((stat, i) => (
        <div
          key={stat.label}
          className={`stat-card flex items-center gap-3 px-4 py-2 rounded-xl ${stat.bg} border ${stat.border} ${stat.glow || ''} min-w-fit cursor-default`}
          style={{ animationDelay: `${i * 50}ms` }}
        >
          <div className={`relative p-1.5 rounded-lg ${stat.bg}`}>
            <stat.icon size={15} className={stat.color} />
            {stat.pulse && (
              <div className="absolute inset-0 rounded-lg bg-red-500/20 blink-dot" />
            )}
          </div>
          <div>
            <p className="text-base font-bold text-white leading-none clock-display">{stat.value}</p>
            <p className="text-[9px] text-slate-500 font-medium uppercase tracking-wider mt-0.5">
              {stat.label}
            </p>
          </div>
        </div>
      ))}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Resolution Rate */}
      <div className="stat-card flex items-center gap-3 px-4 py-2 rounded-xl bg-white/[0.02] border border-white/[0.05] min-w-fit cursor-default">
        <div className="relative w-8 h-8">
          <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="3"
            />
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="url(#grad)"
              strokeWidth="3"
              strokeDasharray={`${responseRate}, 100`}
              strokeLinecap="round"
              style={{ transition: 'stroke-dasharray 0.6s ease' }}
            />
            <defs>
              <linearGradient id="grad" x1="0%" y1="0%" x2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-emerald-300 clock-display">
            {responseRate}%
          </span>
        </div>
        <div>
          <p className="text-xs font-semibold text-white leading-none">{doneTasks} Resolved</p>
          <p className="text-[9px] text-slate-500 font-medium mt-0.5">Resolution Rate</p>
        </div>
      </div>
    </div>
  );
}
