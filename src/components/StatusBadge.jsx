import React from 'react';

const BADGE_CONFIG = {
  // Condition badges
  'Visible Blockage': {
    style: 'bg-rose-50/90 text-rose-700 border-rose-200/90 shadow-xs shadow-rose-500/10 backdrop-blur-md',
    dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
  },
  'No Visible Blockage': {
    style: 'bg-emerald-50/90 text-emerald-800 border-emerald-200/90 shadow-xs shadow-emerald-500/10 backdrop-blur-md',
    dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
  },
  'Unclear': {
    style: 'bg-slate-100/90 text-slate-700 border-slate-200/90 shadow-xs backdrop-blur-md',
    dot: 'bg-slate-400'
  },

  // Priority badges
  'High': {
    style: 'bg-rose-50/90 text-rose-700 border-rose-200/90 shadow-xs shadow-rose-500/10 backdrop-blur-md',
    dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
  },
  'Medium': {
    style: 'bg-amber-50/90 text-amber-800 border-amber-200/90 shadow-xs shadow-amber-500/10 backdrop-blur-md',
    dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
  },
  'Low': {
    style: 'bg-emerald-50/90 text-emerald-800 border-emerald-200/90 shadow-xs shadow-emerald-500/10 backdrop-blur-md',
    dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
  },
  'Provisional': {
    style: 'bg-sky-50/90 text-sky-800 border-sky-200/90 shadow-xs shadow-sky-500/10 backdrop-blur-md',
    dot: 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.6)]'
  },

  // Maintenance badges
  'Pending': {
    style: 'bg-amber-50/90 text-amber-800 border-amber-200/90 shadow-xs shadow-amber-500/10 backdrop-blur-md',
    dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
  },
  'In Progress': {
    style: 'bg-cyan-50/90 text-cyan-800 border-cyan-200/90 shadow-xs shadow-cyan-500/15 backdrop-blur-md',
    dot: 'bg-cyan-500 animate-pulse shadow-[0_0_8px_rgba(6,182,212,0.8)]'
  },
  'Completed': {
    style: 'bg-emerald-50/90 text-emerald-800 border-emerald-200/90 shadow-xs shadow-emerald-500/10 backdrop-blur-md',
    dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
  },

  // Inspection status
  'Requires Maintenance': {
    style: 'bg-rose-50/90 text-rose-700 border-rose-200/90 shadow-xs shadow-rose-500/10 backdrop-blur-md',
    dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
  },
  'In Maintenance': {
    style: 'bg-cyan-50/90 text-cyan-800 border-cyan-200/90 shadow-xs shadow-cyan-500/15 backdrop-blur-md',
    dot: 'bg-cyan-500 animate-pulse shadow-[0_0_8px_rgba(6,182,212,0.8)]'
  },
  'Normal': {
    style: 'bg-emerald-50/90 text-emerald-800 border-emerald-200/90 shadow-xs shadow-emerald-500/10 backdrop-blur-md',
    dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
  },
  'Re-inspection Needed': {
    style: 'bg-sky-50/90 text-sky-800 border-sky-200/90 shadow-xs backdrop-blur-md',
    dot: 'bg-sky-500'
  }
};

export default function StatusBadge({ status, size = 'sm', pulse = false }) {
  const config = BADGE_CONFIG[status] || {
    style: 'bg-slate-100/90 text-slate-700 border-slate-200 backdrop-blur-md',
    dot: 'bg-slate-400'
  };

  const sizeClasses = size === 'xs' ? 'text-[11px] px-2.5 py-0.5' : 'text-xs px-3 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold border rounded-full font-body tracking-tight shadow-xs transition-all aero-pill ${sizeClasses} ${config.style}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${pulse ? 'animate-ping' : ''} ${config.dot}`} />
      <span>{status}</span>
    </span>
  );
}
