import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Droplets,
  Sparkles,
  ArrowUpRight,
  ShieldAlert,
  Wrench,
  ChevronRight,
  MapPin,
  Activity,
  CheckCircle2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/StatusBadge';
import InteractiveMap from '../components/InteractiveMap';
import InspectionDetailModal from '../components/InspectionDetailModal';
import AIDisclaimer from '../components/AIDisclaimer';

export default function Dashboard() {
  const { wells, inspections, maintenance, floodRiskZones } = useApp();
  const [selectedInspection, setSelectedInspection] = useState(null);

  const totalWells = wells.length;
  const blockedWells = wells.filter((w) => w.currentCondition === 'Visible Blockage').length;
  const highPriorityCount = wells.filter((w) => w.priorityLevel === 'High').length;
  const pendingMaintenance = maintenance.filter((m) => m.status === 'Pending' || m.status === 'In Progress').length;
  const recentInspections = inspections.slice(0, 5);

  const handleSelectWellFromMap = (well) => {
    const match = inspections.find((ins) => ins.wellId === well.id);
    if (match) {
      setSelectedInspection(match);
    } else {
      setSelectedInspection({
        id: `REC-${well.id}`,
        wellId: well.id,
        wellName: well.name,
        district: well.district,
        date: well.lastInspected,
        inspector: well.inspectorName,
        result: well.currentCondition,
        confidence: '95.0%',
        notes: well.notes,
        photoUrl: well.photoUrl,
        status: well.currentCondition === 'Visible Blockage' ? 'Requires Maintenance' : 'Normal'
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Monitoring Dashboard
            </h1>
            <span className="text-[11px] font-mono px-3 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 shadow-xs">
              Live Basin Grid
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Real-time infiltration well intake condition, GIS flood vulnerability triage, and maintenance telemetry across DKI Jakarta.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <AIDisclaimer />
          <Link
            to="/ai-analysis"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-primary text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <Sparkles className="w-4 h-4 text-cyan-200" />
            <span>AI Vision Engine</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Strip: High-Contrast Glass Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Wells */}
        <div className="glass-card p-5 rounded-2xl flex items-center justify-between group">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Infiltration Wells
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1 tracking-tight">
              {totalWells}
            </div>
            <div className="text-[11px] text-slate-600 mt-1 flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-sky-500 shadow-sm"></span>
              <span>5 Administrative Areas</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-400 to-blue-500 flex items-center justify-center text-white shadow-md shadow-cyan-500/30 group-hover:scale-105 transition-transform border border-white/60">
            <Droplets className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Card 2: Blockages */}
        <div className="glass-card p-5 rounded-2xl flex items-center justify-between group">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Intake Blockages
            </div>
            <div className="text-3xl font-extrabold text-rose-600 mt-1 tracking-tight">
              {blockedWells}
            </div>
            <div className="text-[11px] text-rose-700 mt-1 flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              <span>{Math.round((blockedWells / totalWells) * 100)}% intake obstruction</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-500 to-red-600 flex items-center justify-center text-white shadow-md shadow-rose-500/30 group-hover:scale-105 transition-transform border border-white/60">
            <AlertTriangle className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Card 3: High Priority */}
        <div className="glass-card p-5 rounded-2xl flex items-center justify-between group">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              High Risk Triage
            </div>
            <div className="text-3xl font-extrabold text-amber-600 mt-1 tracking-tight">
              {highPriorityCount}
            </div>
            <div className="text-[11px] text-amber-800 mt-1 flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span>Critical flood corridors</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-md shadow-amber-500/30 group-hover:scale-105 transition-transform border border-white/60">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Card 4: Active Maintenance */}
        <div className="glass-card p-5 rounded-2xl flex items-center justify-between group">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Active Desilting Work
            </div>
            <div className="text-3xl font-extrabold text-emerald-700 mt-1 tracking-tight">
              {pendingMaintenance}
            </div>
            <div className="text-[11px] text-emerald-800 mt-1 flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Queued &amp; active tasks</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-400 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/30 group-hover:scale-105 transition-transform border border-white/60">
            <Wrench className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {/* Main Interactive Map & Risk Corridors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Map Panel (8 cols) */}
        <div className="lg:col-span-8 content-card p-3 sm:p-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 sm:px-2 pb-3 mb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-sm"></span>
              <span className="text-xs font-bold text-slate-900">DKI Infiltration Well Geographic Matrix</span>
            </div>
            <Link to="/map" className="text-xs font-bold text-sky-700 hover:text-sky-800 flex items-center gap-1 transition-colors">
              <span>Open Full GIS Map</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner">
            <InteractiveMap
              wells={wells}
              floodZones={floodRiskZones}
              height="410px"
              onSelectWell={handleSelectWellFromMap}
            />
          </div>
        </div>

        {/* Compact Corridors List (4 cols) */}
        <div className="lg:col-span-4 content-card shadow-xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">Flood Vulnerability Zones</span>
            </div>
            <span className="text-[10px] text-sky-800 font-mono bg-white px-2.5 py-0.5 rounded-full border border-sky-200 font-bold shadow-xs">
              5 Zones
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto">
            {floodRiskZones.map((zone, idx) => (
              <div key={idx} className="p-3.5 hover:bg-sky-50/50 transition-colors text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 truncate">{zone.zoneName}</span>
                  <StatusBadge status={zone.riskLevel} size="xs" />
                </div>
                <div className="text-[11px] text-slate-500 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-600">
                    <MapPin className="w-3 h-3 text-sky-600" />
                    {zone.district}
                  </span>
                  <span className="font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[10px]">
                    {zone.blockedWellsCount} blocked
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Inspections Table */}
      <div className="content-card shadow-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shadow-sm"></span>
            <span className="text-xs font-bold text-slate-900">Recent Field Inspections</span>
          </div>
          <Link to="/inspections" className="text-xs font-bold text-sky-700 hover:text-sky-800 flex items-center gap-1 transition-colors">
            <span>View All Records</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
              <tr>
                <th className="py-3.5 px-5">Well Identification</th>
                <th className="py-3.5 px-3">District</th>
                <th className="py-3.5 px-3">Date</th>
                <th className="py-3.5 px-3">Condition</th>
                <th className="py-3.5 px-3">AI Confidence</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentInspections.map((ins) => (
                <tr key={ins.id} className="hover:bg-sky-50/50 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-slate-800">{ins.wellName}</td>
                  <td className="py-3.5 px-3 text-slate-600 font-medium">{ins.district}</td>
                  <td className="py-3.5 px-3 font-mono text-slate-500 text-[11px]">{ins.date}</td>
                  <td className="py-3.5 px-3">
                    <StatusBadge status={ins.result} size="xs" />
                  </td>
                  <td className="py-3.5 px-3 font-mono font-bold text-emerald-700 text-[11px]">{ins.confidence}</td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      onClick={() => setSelectedInspection(ins)}
                      className="px-3.5 py-1.5 rounded-full bg-white hover:bg-sky-50 text-sky-900 text-[11px] font-bold transition-all border border-sky-200 shadow-xs"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {selectedInspection && (
        <InspectionDetailModal
          record={selectedInspection}
          onClose={() => setSelectedInspection(null)}
        />
      )}
    </div>
  );
}
