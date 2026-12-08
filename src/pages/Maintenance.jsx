import React, { useState } from 'react';
import {
  Camera,
  Edit3,
  Search,
  Upload,
  ImageOff
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { USER_ROLES } from '../data/authDemoData';
import { compressUploadedImage } from '../utils/visionAnalyzer';
import StatusBadge from '../components/StatusBadge';
import AIDisclaimer from '../components/AIDisclaimer';

export default function Maintenance() {
  const { maintenance, updateMaintenanceStatus } = useApp();
  const { currentUser } = useAuth();
  const isTechnician = currentUser?.role === USER_ROLES.TECHNICIAN;

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecordToUpdate, setSelectedRecordToUpdate] = useState(null);

  const [newStatus, setNewStatus] = useState('In Progress');
  const [newProgress, setNewProgress] = useState(50);
  const [newNote, setNewNote] = useState('');
  const [afterPhotoUrl, setAfterPhotoUrl] = useState('');

  const pendingCount = maintenance.filter((m) => m.status === 'Pending').length;
  const inProgressCount = maintenance.filter((m) => m.status === 'In Progress').length;
  const completedCount = maintenance.filter((m) => m.status === 'Completed').length;

  const filteredRecords = maintenance.filter((item) => {
    const matchesFilter = statusFilter === 'ALL' || item.status === statusFilter;
    const matchesSearch =
      item.wellName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.district.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleOpenUpdate = (item) => {
    setSelectedRecordToUpdate(item);
    setNewStatus(item.status);
    setNewProgress(item.progressPercent || (item.status === 'Completed' ? 100 : 50));
    setNewNote('');
    setAfterPhotoUrl(item.afterPhoto || '');
  };

  const handleAfterPhotoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressUploadedImage(file);
      setAfterPhotoUrl(compressed.dataUrl);
    } catch (err) {
      alert(err.message || 'Failed to upload image.');
    }
  };

  const handleSaveUpdate = (e) => {
    e.preventDefault();
    if (!selectedRecordToUpdate) return;

    updateMaintenanceStatus(
      selectedRecordToUpdate.id,
      newStatus,
      newNote || `Status updated to ${newStatus}.`,
      newProgress,
      afterPhotoUrl || selectedRecordToUpdate.afterPhoto || null
    );

    setSelectedRecordToUpdate(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Maintenance Tracker
            </h1>
            <span className="text-[11px] font-mono px-3 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 shadow-xs">
              Field Desilting
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Track desilting, debris clearing, and before &amp; after photographic verification for each municipal drainage well.
          </p>
        </div>
        <AIDisclaimer />
      </div>

      {/* Tabs & Search Strip */}
      <div className="content-card p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'All Orders', count: maintenance.length },
            { id: 'Pending', label: 'Queued', count: pendingCount },
            { id: 'In Progress', label: 'In Progress', count: inProgressCount },
            { id: 'Completed', label: 'Completed', count: completedCount }
          ].map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
                  isActive
                    ? 'btn-primary shadow-md'
                    : 'text-slate-600 hover:text-sky-900 bg-slate-50 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-extrabold ${
                    isActive ? 'bg-white/25 text-white' : 'bg-sky-100 text-sky-900'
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
            placeholder="Search work order or well..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 font-medium"
          />
        </div>
      </div>

      {/* Maintenance Cards */}
      {filteredRecords.length === 0 ? (
        <div className="content-card p-10 text-center space-y-2 text-xs text-slate-500">
          <ImageOff className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="font-bold text-slate-700 text-sm">No Maintenance Work Orders Found</div>
          <p>Maintenance tasks assigned by Admin will be tracked here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRecords.map((item) => (
          <div key={item.id} className="content-card p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[10px] text-sky-800 bg-sky-100 px-2.5 py-0.5 rounded-full font-bold">
                    {item.id}
                  </span>
                  <StatusBadge status={item.status} size="xs" />
                </div>
                <h3 className="font-bold text-base text-slate-900">
                  {item.wellName} ({item.district})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Action Required: {item.actionRequired || item.actionType || item.issueDescription}
                </p>
              </div>
              {isTechnician && (
                <button
                  onClick={() => handleOpenUpdate(item)}
                  className="px-4 py-2 rounded-xl btn-primary text-xs font-bold flex items-center gap-2 self-start sm:self-auto shrink-0 shadow-md"
                >
                  <Edit3 className="w-3.5 h-3.5 text-cyan-200" />
                  <span>Update Status</span>
                </button>
              )}
            </div>

            {/* Before / After Photo Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-xs"></span>
                    Before (Blocked Inflow)
                  </span>
                </div>
                <div className="aspect-16/9 rounded-xl overflow-hidden bg-slate-950 border border-slate-200 shadow-inner">
                  {item.beforePhoto ? (
                    <img src={item.beforePhoto} alt="Before" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">No photo available</div>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-xs"></span>
                    After (Clean Percolation)
                  </span>
                </div>
                <div className="aspect-16/9 rounded-xl overflow-hidden bg-slate-950 border border-slate-200 flex items-center justify-center shadow-inner">
                  {item.afterPhoto ? (
                    <img src={item.afterPhoto} alt="After" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-xs text-cyan-400 flex items-center gap-2">
                      <Camera className="w-4 h-4 text-cyan-500" />
                      <span>Pending field verification photo</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Progress bar & Team */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-slate-600 font-medium">Progress: <strong className="text-sky-900 font-mono font-bold">{item.progressPercent}%</strong></span>
                <div className="w-40 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-sky-400 via-teal-400 to-emerald-500 shadow-xs"
                    style={{ width: `${item.progressPercent}%` }}
                  />
                </div>
              </div>
              <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                <span>Field Squad:</span>
                <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 shadow-xs">
                  {item.assignedTeam}
                </span>
              </div>
            </div>
          </div>
          ))}
        </div>
      )}

      {/* Update Modal */}
      {selectedRecordToUpdate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="content-card w-full max-w-md max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-base text-slate-900">Update Work Order Status</h4>
              <button onClick={() => setSelectedRecordToUpdate(null)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
            </div>

            <form onSubmit={handleSaveUpdate} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Work Status:</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-bold"
                >
                  <option value="Pending">Pending (Queued)</option>
                  <option value="In Progress">In Progress (Field Cleaning)</option>
                  <option value="Completed">Completed (Cleared &amp; Verified)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Completion Progress ({newProgress}%):</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="10"
                  value={newProgress}
                  onChange={(e) => setNewProgress(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">After-Repair Photo Upload (Optional):</label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold border border-slate-200">
                    <Upload className="w-3.5 h-3.5 text-sky-600" />
                    <span>{afterPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    <input type="file" accept="image/*" onChange={handleAfterPhotoFile} className="hidden" />
                  </label>
                  {afterPhotoUrl && (
                    <img src={afterPhotoUrl} alt="After preview" className="w-12 h-12 rounded-lg object-cover border border-emerald-300" />
                  )}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Operational Update Note:</label>
                <textarea
                  rows="3"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record work details (e.g., cleared 4kg leaf sludge and sediment)..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRecordToUpdate(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl btn-primary font-bold shadow-md"
                >
                  Save Progress
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
