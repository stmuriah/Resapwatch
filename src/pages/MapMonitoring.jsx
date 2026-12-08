import React, { useState } from 'react';
import {
  MapPin,
  Layers,
  Filter,
  Search,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Droplets,
  Calendar,
  Sparkles,
  Wrench,
  ChevronRight,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import InteractiveMap from '../components/InteractiveMap';
import StatusBadge from '../components/StatusBadge';
import InspectionDetailModal from '../components/InspectionDetailModal';
import AIDisclaimer from '../components/AIDisclaimer';
import { Link } from 'react-router-dom';

export default function MapMonitoring() {
  const { wells, floodRiskZones, inspections } = useApp();

  const [selectedWell, setSelectedWell] = useState(wells[0] || null);
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Filter wells for the side list
  const filteredWells = wells.filter((well) => {
    const matchesSearch =
      well.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      well.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      well.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
      well.address.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPriority =
      priorityFilter === 'ALL' || well.priorityLevel === priorityFilter;

    const matchesDistrict =
      districtFilter === 'ALL' || well.district === districtFilter;

    return matchesSearch && matchesPriority && matchesDistrict;
  });

  const getInspectionForWell = (wellId) => {
    return (
      inspections.find((i) => i.wellId === wellId) || {
        id: `REC-${wellId}`,
        wellId: selectedWell?.id,
        wellName: selectedWell?.name,
        district: selectedWell?.district,
        date: selectedWell?.lastInspected,
        inspector: selectedWell?.inspectorName,
        result: selectedWell?.currentCondition,
        confidence: '95.0%',
        notes: selectedWell?.notes,
        photoUrl: selectedWell?.photoUrl,
        status: selectedWell?.currentCondition === 'Visible Blockage' ? 'Requires Maintenance' : 'Normal'
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Map Monitoring &amp; Spatial Grid
            </h1>
            <span className="text-[11px] font-mono px-3 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 shadow-xs">
              GIS Telemetry
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Geographic distribution of infiltration wells, live condition pins, and flood vulnerability zones across DKI Jakarta.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <AIDisclaimer />
          <Link
            to="/priority"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-primary text-xs font-bold transition-all shadow-md shrink-0"
          >
            <span>Priority Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Main Grid: Interactive Map (8 cols) + Well Explorer Panel (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Container (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="content-card p-3.5 shadow-xl">
            <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner">
              <InteractiveMap
                wells={wells}
                floodZones={floodRiskZones}
                height="600px"
                onSelectWell={(well) => setSelectedWell(well)}
                showControls={true}
              />
            </div>
          </div>

          {/* Quick stats below map: High-Contrast Glass Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="glass-card p-4 rounded-xl shadow-xs">
              <span className="text-rose-600 block text-[11px] font-bold uppercase tracking-wider">
                Blocked Intakes
              </span>
              <span className="font-extrabold text-2xl text-rose-600 mt-1 block">
                {wells.filter((w) => w.currentCondition === 'Visible Blockage').length} Wells
              </span>
            </div>
            <div className="glass-card p-4 rounded-xl shadow-xs">
              <span className="text-amber-700 block text-[11px] font-bold uppercase tracking-wider">
                High Priority
              </span>
              <span className="font-extrabold text-2xl text-amber-600 mt-1 block">
                {wells.filter((w) => w.priorityLevel === 'High').length} Wells
              </span>
            </div>
            <div className="glass-card p-4 rounded-xl shadow-xs">
              <span className="text-sky-700 block text-[11px] font-bold uppercase tracking-wider">
                Provisional
              </span>
              <span className="font-extrabold text-2xl text-sky-800 mt-1 block">
                {wells.filter((w) => w.priorityLevel === 'Provisional').length} Wells
              </span>
            </div>
            <div className="glass-card p-4 rounded-xl shadow-xs">
              <span className="text-emerald-700 block text-[11px] font-bold uppercase tracking-wider">
                Clean Inflow
              </span>
              <span className="font-extrabold text-2xl text-emerald-700 mt-1 block">
                {wells.filter((w) => w.currentCondition === 'No Visible Blockage').length} Wells
              </span>
            </div>
          </div>
        </div>

        {/* Well Explorer Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Selected Well Feature Card */}
          {selectedWell ? (
            <div className="content-card p-5 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-[10px] text-sky-800 bg-sky-100 px-2.5 py-0.5 rounded-full font-bold">
                    {selectedWell.code}
                  </span>
                  <h3 className="font-bold text-base text-slate-900 leading-snug mt-1">
                    {selectedWell.name}
                  </h3>
                </div>
                <StatusBadge status={selectedWell.priorityLevel} size="xs" />
              </div>

              {/* Thumbnail */}
              <div className="relative rounded-xl overflow-hidden aspect-16/10 bg-slate-950 border border-slate-200 shadow-inner">
                {selectedWell.photoUrl ? (
                  <img
                    src={selectedWell.photoUrl}
                    alt={selectedWell.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                    No photo available
                  </div>
                )}
                <div className="absolute top-2.5 left-2.5">
                  <StatusBadge status={selectedWell.currentCondition} size="xs" />
                </div>
              </div>

              {/* Data attributes */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">District</span>
                  <span className="font-bold text-slate-800">{selectedWell.district}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Flood Risk</span>
                  <span className="font-bold text-slate-800">{selectedWell.floodVulnerability}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Dimensions</span>
                  <span className="font-bold text-slate-800">{selectedWell.depthMeters}m / {selectedWell.diameterCm}cm</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Last Inspected</span>
                  <span className="font-bold text-slate-800">{selectedWell.lastInspected}</span>
                </div>
              </div>

              <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/80 leading-relaxed">
                <span className="font-bold block mb-1 text-slate-900 text-[11px] uppercase tracking-wider">Field Observation:</span>
                {selectedWell.notes || "No additional technical notes."}
              </div>

              {/* Card Actions */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setDetailModalOpen(true)}
                  className="flex-1 py-2 px-3 rounded-xl btn-primary text-xs font-bold text-center shadow-md"
                >
                  View Details
                </button>
                <Link
                  to="/ai-analysis"
                  className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sky-800 shadow-xs transition-all"
                  title="Run AI Recheck"
                >
                  <Sparkles className="w-4 h-4 text-sky-600" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="content-card p-6 shadow-xl text-center text-xs text-slate-500">
              Select a well marker on the map to view data.
            </div>
          )}

          {/* Filterable Wells List Panel */}
          <div className="content-card p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                Well Telemetry Roster ({filteredWells.length})
              </h3>
            </div>

            {/* Mini Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search well name, code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 font-medium"
              />
            </div>

            {/* Wells scroll list */}
            <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1">
              {filteredWells.map((w) => (
                <button
                  key={w.id}
                  onClick={() => setSelectedWell(w)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between text-xs ${
                    selectedWell?.id === w.id
                      ? 'bg-sky-50 border-sky-400 font-bold shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-bold text-slate-900 leading-tight truncate">
                      {w.name}
                    </div>
                    <div className="text-[10px] text-sky-800 font-mono mt-0.5 truncate font-semibold">
                      {w.district} &bull; {w.code}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={w.priorityLevel} size="xs" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal if opened */}
      {detailModalOpen && selectedWell && (
        <InspectionDetailModal
          record={getInspectionForWell(selectedWell.id)}
          onClose={() => setDetailModalOpen(false)}
        />
      )}
    </div>
  );
}
