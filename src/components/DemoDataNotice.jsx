import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function DemoDataNotice({ compact = false }) {
  const { resetDemoData } = useApp();

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50/90 text-cyan-900 border border-cyan-300 shadow-xs aero-pill backdrop-blur-md">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
        LIVE TELEMETRY
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2 bg-gradient-to-r from-[#061F26]/90 via-[#0A2E3B]/90 to-[#04161C]/90 backdrop-blur-xl border-b border-cyan-500/25 text-xs text-cyan-100/90 shadow-md">
      <div className="flex items-center gap-2.5">
        <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] tracking-wider font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-xs flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
          AQUA SIMULATION MODE
        </span>
        <span className="text-cyan-100/80 text-xs">

          Simulated infiltration records and aperture photos for DKI Jakarta flood mitigation telemetry.
        </span>
      </div>
      <button
        onClick={resetDemoData}
        title="Reset mock records to initial state"
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-cyan-950/70 hover:bg-cyan-900/80 px-3 py-1 rounded-full border border-cyan-500/30 transition-all shadow-xs aero-pill hover:shadow-[0_0_12px_rgba(6,182,212,0.3)]"
      >
        <RotateCcw className="w-3 h-3 text-cyan-400" />
        Reset Mock Records
      </button>
    </div>
  );
}
