import React, { useState } from 'react';
import {
  Search,
  Filter,
  Sparkles,
  MapPin,
  Calendar,
  User,
  AlertTriangle,
  ChevronRight,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/StatusBadge';
import InspectionDetailModal from '../components/InspectionDetailModal';
import AIDisclaimer from '../components/AIDisclaimer';
import { Link } from 'react-router-dom';

export default function Inspections() {
  const { inspections } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [conditionFilter, setConditionFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState(null);

  const filteredInspections = inspections.filter((ins) => {
    const matchesSearch =
      ins.wellName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ins.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ins.wellId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ins.district && ins.district.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (ins.inspector && ins.inspector.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCondition =
      conditionFilter === 'ALL' || ins.result === conditionFilter;

    const matchesDistrict =
      districtFilter === 'ALL' || ins.district === districtFilter;

    return matchesSearch && matchesCondition && matchesDistrict;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Inspection Records
            </h1>
            <span className="text-[11px] font-mono px-3 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 shadow-xs">
              {filteredInspections.length} Records
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Photographic logs, AI surface aperture classification, and field inspector assessments.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <AIDisclaimer />
          <Link
            to="/ai-analysis"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-primary text-xs font-bold transition-all shadow-md shrink-0"
          >
            <Sparkles className="w-4 h-4 text-cyan-200" />
            <span>New Inspection</span>
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="content-card p-4 shadow-xl flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by well name, ID, or district..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 text-slate-800 font-medium"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="py-2 px-3 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          >
            <option value="ALL">All Inflow Conditions</option>
            <option value="Visible Blockage">Visible Blockage</option>
            <option value="No Visible Blockage">No Visible Blockage</option>
            <option value="Unclear">Unclear</option>
          </select>

          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="py-2 px-3 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          >
            <option value="ALL">All Jakarta Districts</option>
            <option value="Jakarta Barat">Jakarta Barat</option>
            <option value="Jakarta Utara">Jakarta Utara</option>
            <option value="Jakarta Pusat">Jakarta Pusat</option>
            <option value="Jakarta Selatan">Jakarta Selatan</option>
            <option value="Jakarta Timur">Jakarta Timur</option>
          </select>
        </div>
      </div>

      {/* Grid Cards */}
      {filteredInspections.length === 0 ? (
        <div className="text-center py-16 content-card text-xs text-slate-500 space-y-2 shadow-xl">
          <p className="font-bold text-base text-slate-800">No inspection records found</p>
          <p className="text-xs text-slate-500">Try adjusting your search criteria or filter options above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredInspections.map((ins) => (
            <div
              key={ins.id}
              onClick={() => setSelectedRecord(ins)}
              className="group cursor-pointer content-card shadow-lg hover:shadow-2xl transition-all overflow-hidden flex flex-col hover:-translate-y-1"
            >
              <div className="relative aspect-16/10 bg-slate-950 overflow-hidden">
                <img
                  src={ins.photoUrl}
                  alt={ins.wellName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3">
                  <StatusBadge status={ins.result} size="xs" />
                </div>
                <div className="absolute bottom-3 right-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-900/85 text-cyan-300 border border-cyan-400/40 backdrop-blur-md shadow-xs">
                    {ins.confidence}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-[10px] font-mono text-slate-500 mb-1 flex items-center justify-between font-bold">
                    <span>{ins.id}</span>
                    <span>{ins.date}</span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-1 group-hover:text-sky-700 transition-colors">
                    {ins.wellName}
                  </h3>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{ins.district}</span>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 truncate max-w-[140px] text-[11px] font-medium">{ins.inspector}</span>
                  <span className="font-bold text-sky-700 group-hover:text-sky-800 flex items-center gap-0.5 text-xs">
                    View Record
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedRecord && (
        <InspectionDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}
    </div>
  );
}
