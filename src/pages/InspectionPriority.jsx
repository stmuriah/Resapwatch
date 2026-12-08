import React, { useState } from 'react';
import {
  AlertTriangle,
  Search,
  Filter,
  ArrowRight,
  Sparkles,
  Calendar,
  MapPin,
  Wrench,
  CheckCircle2,
  Info
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/StatusBadge';
import InspectionDetailModal from '../components/InspectionDetailModal';
import AIDisclaimer from '../components/AIDisclaimer';
import { Link } from 'react-router-dom';

export default function InspectionPriority() {
  const { wells, inspections } = useApp();
  const [priorityTab, setPriorityTab] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  const highCount = wells.filter((w) => w.priorityLevel === 'High').length;
  const mediumCount = wells.filter((w) => w.priorityLevel === 'Medium').length;
  const lowCount = wells.filter((w) => w.priorityLevel === 'Low').length;
  const provisionalCount = wells.filter((w) => w.priorityLevel === 'Provisional').length;

  const filteredWells = wells.filter((w) => {
    const matchesTab = priorityTab === 'ALL' || w.priorityLevel === priorityTab;
    const matchesSearch =
      w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.district.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const handleOpenDetail = (well) => {
    const match = inspections.find((i) => i.wellId === well.id);
    if (match) {
      setSelectedRecord(match);
    } else {
      setSelectedRecord({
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
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Inspection Priority Matrix
            </h1>
            <span className="text-[11px] font-mono px-3 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 shadow-xs">
              Flood Risk Triage
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Dynamic triage computed from optical aperture condition and spatial flood vulnerability.
          </p>
        </div>
        <AIDisclaimer />
      </div>

      {/* Tabs & Search Filter Strip */}
      <div className="content-card p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'All Wells', count: wells.length },
            { id: 'High', label: 'High Priority', count: highCount },
            { id: 'Medium', label: 'Medium', count: mediumCount },
            { id: 'Low', label: 'Low', count: lowCount },
            { id: 'Provisional', label: 'Provisional', count: provisionalCount }
          ].map((tab) => {
            const isActive = priorityTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setPriorityTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
                  isActive
                    ? 'btn-primary shadow-md'
                    : 'text-slate-600 hover:text-sky-900 bg-slate-50 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-extrabold ${
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-sky-100 text-sky-900'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search well name, code, district..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 font-medium"
          />
        </div>
      </div>

      {/* Clean Glass Table */}
      <div className="content-card shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
              <tr>
                <th className="py-3.5 px-5">Well Identification</th>
                <th className="py-3.5 px-3">District</th>
                <th className="py-3.5 px-3">Condition</th>
                <th className="py-3.5 px-3">Flood Vulnerability</th>
                <th className="py-3.5 px-3">Triage Priority</th>
                <th className="py-3.5 px-3">Last Inspected</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWells.map((well) => (
                <tr key={well.id} className="hover:bg-sky-50/40 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-slate-800">
                    <div>{well.name}</div>
                    <div className="text-[10px] text-sky-700 font-mono">{well.code}</div>
                  </td>
                  <td className="py-3.5 px-3 text-slate-600 font-medium">{well.district}</td>
                  <td className="py-3.5 px-3">
                    <StatusBadge status={well.currentCondition} size="xs" />
                  </td>
                  <td className="py-3.5 px-3">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-xs ${
                      well.floodVulnerability === 'High'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : well.floodVulnerability === 'Medium'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}>
                      {well.floodVulnerability}
                    </span>
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusBadge status={well.priorityLevel} size="xs" pulse={well.priorityLevel === 'High'} />
                  </td>
                  <td className="py-3.5 px-3 font-mono text-slate-500 text-[11px]">{well.lastInspected}</td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      onClick={() => handleOpenDetail(well)}
                      className="px-3.5 py-1.5 rounded-full bg-white hover:bg-sky-50 text-sky-900 text-[11px] font-bold transition-all border border-sky-200 shadow-xs"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRecord && (
        <InspectionDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}
    </div>
  );
}
