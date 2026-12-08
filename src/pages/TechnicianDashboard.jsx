import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import {
  Wrench,
  CheckCircle2,
  Clock,
  MapPin,
  AlertTriangle,
  Upload,
  Send,
  Check,
  ImageOff,
  Trash2,
  PlayCircle
} from 'lucide-react';
import { compressUploadedImage } from '../utils/visionAnalyzer';

export default function TechnicianDashboard() {
  const { currentUser } = useAuth();
  const { maintenance, submitWorkForApproval, updateMaintenanceStatus } = useApp();

  const [activeTab, setActiveTab] = useState('All');
  const [activeOrderModal, setActiveOrderModal] = useState(null);

  // Work submission form state (zero hardcoded demo after-photos!)
  const [progressPercent, setProgressPercent] = useState(100);
  const [afterPhoto, setAfterPhoto] = useState('');
  const [photoMeta, setPhotoMeta] = useState(null);
  const [workNotes, setWorkNotes] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [checklist, setChecklist] = useState({
    desiltingCompleted: true,
    jetFlushed: true,
    grateSecured: true,
    debrisBagged: true
  });
  const [submittingSuccess, setSubmittingSuccess] = useState(false);

  // Strict task filtering for assigned technician
  const myWorkOrders = maintenance.filter((order) => {
    if (!currentUser) return false;
    const idMatch = order.assignedTechnicianId && order.assignedTechnicianId === currentUser.id;
    const nameMatch =
      order.leadTechnician &&
      currentUser.name &&
      order.leadTechnician.toLowerCase() === currentUser.name.toLowerCase();
    return idMatch || nameMatch;
  });

  const reworkOrders = myWorkOrders.filter((o) => o.status === 'Rework Requested');
  const pendingOrders = myWorkOrders.filter((o) => o.status === 'Pending' || o.status === 'In Progress');
  const waitingVerificationOrders = myWorkOrders.filter((o) => o.status === 'Pending Verification');
  const completedOrders = myWorkOrders.filter((o) => o.status === 'Completed');

  const filteredOrders = myWorkOrders.filter((order) => {
    if (activeTab === 'Rework') return order.status === 'Rework Requested';
    if (activeTab === 'Active') return order.status === 'Pending' || order.status === 'In Progress';
    if (activeTab === 'Verification') return order.status === 'Pending Verification';
    if (activeTab === 'Completed') return order.status === 'Completed';
    return true;
  });

  const handleOpenOrder = (order) => {
    setActiveOrderModal(order);
    setProgressPercent(order.progressPercent || 100);
    setAfterPhoto(order.afterPhoto || '');
    setPhotoMeta(null);
    setWorkNotes(order.resolutionNotes || '');
    setUploadError('');
  };

  const handleAfterPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const compressed = await compressUploadedImage(file);
      setAfterPhoto(compressed.dataUrl);
      setPhotoMeta({
        fileName: compressed.fileName,
        sizeKb: compressed.fileSizeKb
      });
    } catch (err) {
      setUploadError(err.message || 'Failed to read uploaded image.');
    }
  };

  const handleMarkInProgress = (order) => {
    updateMaintenanceStatus(
      order.id,
      'In Progress',
      `Technician ${currentUser?.name || ''} started on-site repair work.`,
      Math.max(order.progressPercent || 25, 25)
    );
  };

  const handleSubmitForAdminVerification = (e) => {
    e.preventDefault();
    if (!activeOrderModal) return;

    if (!afterPhoto) {
      setUploadError('Please upload an actual After-Repair photo from your device before submitting for verification.');
      return;
    }

    submitWorkForApproval(activeOrderModal.id, {
      afterPhoto,
      progressPercent: Number(progressPercent),
      notes: `${workNotes || 'Repair completed.'} [Actions: Jet Flushed=${checklist.jetFlushed ? 'Yes' : 'No'}, Silt Vacuumed=${checklist.desiltingCompleted ? 'Yes' : 'No'}, Debris Bagged=${checklist.debrisBagged ? 'Yes' : 'No'}]`
    });

    setSubmittingSuccess(true);
    setTimeout(() => {
      setSubmittingSuccess(false);
      setActiveOrderModal(null);
    }, 1500);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Rework Requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Rework Requested by Admin
          </span>
        );
      case 'Pending Verification':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 shadow-xs">
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            Submitted &bull; Pending Admin Approval
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <Wrench className="w-3.5 h-3.5 text-amber-600" />
            In Progress
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Approved &amp; Completed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* ─── Hero Technician Banner ─── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-emerald-700 via-teal-800 to-cyan-900 p-4 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] sm:text-xs font-bold tracking-wide uppercase text-white border border-white/35 shadow-xs">
              <Wrench className="w-3.5 h-3.5 text-emerald-300" />
              <span>SDA Maintenance Crew &bull; Rapid Desilting Squad</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
              Technician Portal &bull; {currentUser?.name || 'Technician'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-50 font-medium max-w-2xl leading-relaxed drop-shadow-xs">
              Execute repairs dispatched by Government Admin, update progress status, and upload real after-repair evidence photos.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-md px-3.5 sm:px-4 py-2 sm:py-3 rounded-2xl border border-white/25 text-left sm:text-right">
              <div className="text-[10px] sm:text-[11px] text-emerald-200 font-mono uppercase">Assigned Unit</div>
              <div className="text-sm sm:text-base font-bold text-white">
                {currentUser?.teamName || currentUser?.department || 'URC SDA'}
              </div>
              <div className="text-[10px] sm:text-xs text-emerald-100 font-semibold">{currentUser?.title || 'Field Technician'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Rework Alert Banner ─── */}
      {reworkOrders.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-rose-50 border-2 border-rose-300 text-rose-900 shadow-md space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-600 text-white shadow-md shadow-rose-600/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-rose-900">
                Action Required: {reworkOrders.length} Work Order(s) Need Rework
              </h3>
              <p className="text-[11px] sm:text-xs text-rose-700">
                Admin reviewed your submission and requested rework. Please address the feedback and upload a new after photo.
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {reworkOrders.map((ro) => (
              <div
                key={ro.id}
                className="p-3 sm:p-3.5 rounded-2xl bg-white border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{ro.id} &bull; {ro.wellName}</span>
                    <span className="font-mono text-[11px] text-slate-400">({ro.wellId})</span>
                  </div>
                  <p className="text-rose-800 font-medium mt-1">
                    <strong>Admin Feedback:</strong> {ro.activityLog?.slice(-1)[0]?.text}
                  </p>
                </div>
                <button
                  onClick={() => handleOpenOrder(ro)}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs shrink-0"
                >
                  Fix &amp; Resubmit Work
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Metrics Strip ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">My Total Orders</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-800">{myWorkOrders.length}</span>
            <Wrench className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Assigned by Admin</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-amber-700 uppercase tracking-wider truncate">Pending / Active</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-600">{pendingOrders.length}</span>
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Ready for repair</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-indigo-700 uppercase tracking-wider truncate">Awaiting Approval</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{waitingVerificationOrders.length}</span>
            <Send className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Under Admin review</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-emerald-700 uppercase tracking-wider truncate">Completed</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{completedOrders.length}</span>
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Verified clean</p>
        </div>
      </div>

      {/* ─── Work Orders List ─── */}
      <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">My Maintenance Work Orders</h2>
            </div>
            <p className="text-xs text-slate-500">
              Start repair tasks, upload real after-repair photos, and submit for Government Admin verification
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold flex-wrap">
            {[
              { id: 'All', label: 'All Orders' },
              { id: 'Active', label: `Active (${pendingOrders.length})` },
              { id: 'Rework', label: `Rework (${reworkOrders.length})` },
              { id: 'Verification', label: `In Verification (${waitingVerificationOrders.length})` },
              { id: 'Completed', label: `Completed (${completedOrders.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === tab.id ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-200 space-y-1.5">
            <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Work Orders Assigned</h3>
            <p className="text-xs text-slate-500">
              Repair tasks dispatched by Government Admin (from Inspector AI or verified Citizen Reports) will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className={`p-5 rounded-3xl border transition-all ${
                  order.status === 'Rework Requested'
                    ? 'bg-rose-50/70 border-rose-300'
                    : order.status === 'Pending Verification'
                    ? 'bg-indigo-50/50 border-indigo-200'
                    : 'bg-slate-50/80 hover:bg-slate-50 border-slate-200/90'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-900">{order.id}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-cyan-100 text-cyan-800">
                        {order.wellId}
                      </span>
                      {order.linkedReportId && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                          Report: {order.linkedReportId}
                        </span>
                      )}
                      {order.linkedAiAnalysisId && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 text-sky-800">
                          AI Ref: {order.linkedAiAnalysisId}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          order.priority === 'Critical' || order.priority === 'High'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {order.priority}
                      </span>
                      {getStatusBadge(order.status)}
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">
                      {order.wellName} &bull; <span className="font-semibold text-slate-600">{order.issueDescription}</span>
                    </h3>

                    <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-cyan-600" />
                        <span>{order.location || order.district}</span>
                      </div>
                      <div className="text-slate-400">|</div>
                      <div>
                        Target: <span className="font-mono font-semibold text-slate-700">{order.targetCompletion}</span>
                      </div>
                    </div>

                    {order.notes && (
                      <p className="text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
                        <strong>Instructions:</strong> {order.notes}
                      </p>
                    )}

                    <div className="space-y-1 pt-1 max-w-md">
                      <div className="flex justify-between text-[11px] font-mono text-slate-600">
                        <span>Work Progress</span>
                        <span className="font-bold text-slate-800">{order.progressPercent || 0}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            order.progressPercent >= 100
                              ? 'bg-emerald-500'
                              : order.status === 'Rework Requested'
                              ? 'bg-rose-500'
                              : 'bg-sky-500'
                          }`}
                          style={{ width: `${order.progressPercent || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200/60">
                    <div className="flex items-center gap-3 justify-center sm:justify-start">
                      {order.beforePhoto && (
                        <div className="text-center">
                          <img
                            src={order.beforePhoto}
                            alt="Before Maintenance"
                            className="w-16 h-16 object-cover rounded-xl border border-slate-300 shadow-xs"
                          />
                          <span className="text-[10px] font-mono text-slate-500 block mt-1">Before</span>
                        </div>
                      )}
                      {order.afterPhoto && (
                        <div className="text-center">
                          <img
                            src={order.afterPhoto}
                            alt="After Maintenance"
                            className="w-16 h-16 object-cover rounded-xl border border-emerald-300 shadow-xs ring-2 ring-emerald-400/30"
                          />
                          <span className="text-[10px] font-mono text-emerald-700 font-bold block mt-1">After</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 w-full sm:w-auto">
                      {order.status === 'Pending' && (
                        <button
                          onClick={() => handleMarkInProgress(order)}
                          className="w-full sm:w-auto px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          Start Work
                        </button>
                      )}
                      <button
                        onClick={() => handleOpenOrder(order)}
                        className={`w-full sm:w-auto px-4 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 min-h-[42px] ${
                          order.status === 'Rework Requested'
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : order.status === 'Completed'
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        {order.status === 'Rework Requested'
                          ? 'Address Rework'
                          : order.status === 'Pending Verification'
                          ? 'Update Evidence'
                          : order.status === 'Completed'
                          ? 'View Record'
                          : 'Complete & Upload Photo'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── Work Order Completion Modal ─── */}
      {activeOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-7 space-y-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold">
                  Technician Work Execution
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {activeOrderModal.id} &bull; {activeOrderModal.wellName}
                </h3>
              </div>
              <button
                onClick={() => setActiveOrderModal(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            {submittingSuccess ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="text-base font-bold text-emerald-900">Work Submitted for Admin Verification!</h4>
                <p className="text-xs text-emerald-700">
                  Order status updated to <strong>Pending Verification</strong>. Admin can now inspect your after photo.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitForAdminVerification} className="space-y-5 text-xs text-slate-700">
                {uploadError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {activeOrderModal.status === 'Rework Requested' && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Admin Rework Instructions:</p>
                      <p className="text-rose-800 mt-0.5">
                        {activeOrderModal.activityLog?.slice(-1)[0]?.text}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Target Well</span>
                    <p className="font-bold text-slate-800">{activeOrderModal.wellId} &bull; {activeOrderModal.district}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Current Status</span>
                    <div className="mt-0.5">{getStatusBadge(activeOrderModal.status)}</div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-bold text-slate-800">Field Progress: {progressPercent}%</label>
                    <span className="text-slate-500 font-mono text-[11px]">
                      {progressPercent >= 100 ? 'Ready for verification' : 'Work in progress'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={progressPercent}
                    onChange={(e) => setProgressPercent(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-slate-900">Standard Desilting Checklist</label>
                  <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    {[
                      { key: 'jetFlushed', label: 'High-pressure water jetting flushed silt from intake pipes' },
                      { key: 'desiltingCompleted', label: 'Sediment vacuum unit emptied chamber to bottom gravel layer' },
                      { key: 'grateSecured', label: 'Cast iron or concrete grate cleaned and locked securely' },
                      { key: 'debrisBagged', label: 'Organic debris and trash bagged for municipal disposal' }
                    ].map((item) => (
                      <div
                        key={item.key}
                        onClick={() => setChecklist((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                        className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-emerald-400 transition-all"
                      >
                        <span className="text-xs text-slate-800 font-medium">{item.label}</span>
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center text-white ${
                            checklist[item.key] ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        >
                          {checklist[item.key] && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Before Photo & Real After Photo Upload */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Before Photo (Initial Evidence)</label>
                    <div className="rounded-2xl overflow-hidden border border-slate-200 h-36 bg-slate-100 flex items-center justify-center">
                      {activeOrderModal.beforePhoto ? (
                        <img
                          src={activeOrderModal.beforePhoto}
                          alt="Before condition"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center text-[11px] text-slate-400 p-3">
                          <ImageOff className="w-6 h-6 mx-auto mb-1" />
                          No before photo recorded
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block font-semibold text-slate-700">
                      After-Repair Photo <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-400 h-36 bg-slate-950 flex items-center justify-center">
                      {afterPhoto ? (
                        <>
                          <img src={afterPhoto} alt="After work evidence" className="w-full h-full object-cover" />
                          {photoMeta && (
                            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-mono">
                              {photoMeta.fileName} &bull; {photoMeta.sizeKb} KB
                            </div>
                          )}
                        </>
                      ) : (
                        <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center gap-1 p-3 text-center text-slate-300 hover:bg-slate-900/70">
                          <ImageOff className="w-6 h-6 text-emerald-300" />
                          <span className="text-xs font-bold text-white">No After Photo Uploaded</span>
                          <span className="text-[10px] text-slate-400">Upload completed repair photo from device</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleAfterPhotoUpload}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200">
                        <Upload className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{afterPhoto ? 'Change Photo' : 'Upload After Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAfterPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {afterPhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setAfterPhoto('');
                            setPhotoMeta(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 font-semibold text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Technician Resolution Notes</label>
                  <textarea
                    rows={2}
                    value={workNotes}
                    onChange={(e) => setWorkNotes(e.target.value)}
                    placeholder="Summarize clearing actions, extracted debris volume, and infiltration test outcome..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  />
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveOrderModal(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-md active:scale-95"
                  >
                    <Send className="w-4 h-4" />
                    Submit for Admin Verification
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
