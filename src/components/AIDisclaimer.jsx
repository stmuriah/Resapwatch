import React from 'react';
import { Eye } from 'lucide-react';

export default function AIDisclaimer({ className = '', variant = 'inline' }) {
  if (variant === 'compact') {
    return (
      <div className={`flex items-start gap-2.5 p-3.5 rounded-2xl aero-glass border border-cyan-200/60 text-xs text-slate-600 ${className}`}>
        <Eye className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
        <span className="leading-relaxed">
          <strong className="text-cyan-900">Optical Clarity Scope:</strong> AI vision analyzes visible surface aperture only. Subsurface soil percolation and subterranean absorption rates require on-site hydraulic telemetry.
        </span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-cyan-200/70 text-[11px] text-cyan-900 shadow-xs backdrop-blur-md aero-pill ${className}`}>
      <Eye className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
      <span>Optical detection covers surface aperture &bull; Subsurface percolation unverified</span>
    </div>
  );
}
