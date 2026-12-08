import React from 'react';
import { X, MapPin, Calendar, User, AlertTriangle, ShieldCheck, Wrench, Layers, ExternalLink } from 'lucide-react';
import StatusBadge from './StatusBadge';
import AIDisclaimer from './AIDisclaimer';
import { Link } from 'react-router-dom';

export default function InspectionDetailModal({ record, onClose }) {
  if (!record) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="content-card w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full font-bold">
                {record.id}
              </span>
              <StatusBadge status={record.result || record.currentCondition} />
            </div>
            <h3 className="font-bold text-lg text-slate-900 leading-tight">
              {record.wellName || record.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Photo & Key Visual */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950 aspect-4/3 flex items-center justify-center shadow-inner">
              {record.photoUrl ? (
                <img
                  src={record.photoUrl}
                  alt={record.wellName || record.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-xs text-cyan-300 flex flex-col items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-amber-400" />
                  <span>No inspection photo available</span>
                </div>
              )}
              <div className="absolute top-3 left-3">
                <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-900/85 text-cyan-300 border border-cyan-400/40 backdrop-blur-md shadow-xs">
                  SURFACE APERTURE
                </span>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                  <span>AI Optical Confidence</span>
                  <span className="font-mono font-extrabold text-slate-900">
                    {record.confidence || '93.4%'}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-sky-400 via-teal-400 to-emerald-500 transition-all duration-700 rounded-full"
                    style={{ width: record.confidence || '93.4%' }}
                  />
                </div>
                <div className="text-[11px] text-slate-600 flex items-center justify-between pt-1">
                  <span>Aperture Status:</span>
                  <span className="font-bold text-slate-900">{record.result || record.currentCondition}</span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>{record.district} {record.subdistrict ? `• ${record.subdistrict}` : ''}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Inspected on {record.date || record.lastInspected}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <User className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Inspector: {record.inspector || record.inspectorName || 'Field Team'}</span>
                </div>
              </div>

              {record.blockageTypes && record.blockageTypes.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-slate-700 block mb-1.5">
                    Identified Impediments:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {record.blockageTypes.map((type, i) => (
                      <span key={i} className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[11px] text-rose-800 font-bold shadow-xs">
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Field Observation Notes */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Inspector Field Assessment
            </h4>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
              {record.notes || "No detailed field notes attached to this record."}
            </div>
          </div>

          {/* AI Scope Disclaimer */}
          <AIDisclaimer variant="compact" />
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/maintenance"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 hover:text-sky-900"
          >
            <Wrench className="w-3.5 h-3.5 text-sky-600" />
            <span>Check Maintenance Log</span>
          </Link>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold btn-primary shadow-md"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
