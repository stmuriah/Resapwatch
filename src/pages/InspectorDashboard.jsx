import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  CheckCircle2,
  Clock,
  MapPin,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
  Check,
  X,
  Upload,
  ImageOff,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { compressUploadedImage, analyzeWellImage } from '../utils/visionAnalyzer';
import StatusBadge from '../components/StatusBadge';

export default function InspectorDashboard() {
  const { currentUser } = useAuth();
  const { patrolTasks, submitInspectorVerification, aiAnalyses } = useApp();

  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedTaskModal, setSelectedTaskModal] = useState(null);

  // Verification modal state (zero hardcoded demo photos)
  const [isIssueConfirmed, setIsIssueConfirmed] = useState(true);
  const [checklist, setChecklist] = useState({
    grateClear: false,
    siltAcceptable: false,
    coverIntact: true,
    noPonding: false,
    sumpClean: false
  });
  const [condition, setCondition] = useState('Visible Blockage');
  const [verificationPhotoUrl, setVerificationPhotoUrl] = useState('');
  const [photoMeta, setPhotoMeta] = useState(null);
  const [notes, setNotes] = useState('');
  const [modalAiResult, setModalAiResult] = useState(null);
  const [isRunningModalAi, setIsRunningModalAi] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  // Filter tasks assigned to current inspector
  const myPatrolTasks = patrolTasks.filter((task) => {
    if (!currentUser) return false;
    const idMatch = task.inspectorId && task.inspectorId === currentUser.id;
    const nameMatch =
      (task.assignedInspector || task.inspectorName || '').toLowerCase() ===
      (currentUser.name || '').toLowerCase();
    return idMatch || nameMatch;
  });

  const filteredTasks = myPatrolTasks.filter((task) => {
    if (activeFilter === 'Assigned') {
      return task.status === 'Assigned' || task.status === 'Scheduled' || task.status === 'In Progress';
    }
    if (activeFilter === 'Completed') return task.status === 'Completed';
    return true;
  });

  const assignedCount = myPatrolTasks.filter(
    (t) => t.status === 'Assigned' || t.status === 'Scheduled' || t.status === 'In Progress'
  ).length;
  const completedCount = myPatrolTasks.filter((t) => t.status === 'Completed').length;
  const myAiSubmissions = aiAnalyses.filter(
    (a) => a.submittedById === currentUser?.id || a.submittedByName === currentUser?.name
  );

  const handleOpenInspectionModal = (task) => {
    setSelectedTaskModal(task);
    setIsIssueConfirmed(true);
    setChecklist({
      grateClear: false,
      siltAcceptable: false,
      coverIntact: true,
      noPonding: false,
      sumpClean: false
    });
    setCondition('Visible Blockage');
    setVerificationPhotoUrl('');
    setPhotoMeta(null);
    setModalAiResult(null);
    setUploadError('');
    setNotes('');
  };

  const handleVerificationPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const compressed = await compressUploadedImage(file);
      setVerificationPhotoUrl(compressed.dataUrl);
      setPhotoMeta({
        fileName: compressed.fileName,
        sizeKb: compressed.fileSizeKb
      });
      setModalAiResult(null);
    } catch (err) {
      setUploadError(err.message || 'Failed to read uploaded image.');
    }
  };

  const handleRunModalAi = async () => {
    const targetImg = verificationPhotoUrl || selectedTaskModal?.citizenPhotoUrl;
    if (!targetImg) return;
    setIsRunningModalAi(true);
    try {
      const result = await analyzeWellImage(targetImg);
      setModalAiResult(result);
    } catch (err) {
      setUploadError(err.message || 'AI analysis failed.');
    } finally {
      setIsRunningModalAi(false);
    }
  };

  const handleSubmitVerification = (e) => {
    e.preventDefault();
    if (!selectedTaskModal) return;

    if (!notes.trim()) {
      setUploadError('Please enter your field verification notes before submitting to Admin.');
      return;
    }

    submitInspectorVerification(selectedTaskModal.id, {
      inspectorId: currentUser?.id || 'USR-INS-01',
      inspectorName: currentUser?.name || 'Field Inspector',
      isIssueConfirmed,
      condition: isIssueConfirmed ? condition : 'Clean & Clear',
      verificationNotes: notes.trim(),
      verificationPhotoUrl: verificationPhotoUrl || selectedTaskModal.citizenPhotoUrl || null,
      checklist,
      aiAnalysisResult: modalAiResult
    });

    setSubmissionSuccess(true);
    setTimeout(() => {
      setSubmissionSuccess(false);
      setSelectedTaskModal(null);
    }, 1500);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* ─── Inspector Header Banner ─── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-teal-700 via-cyan-800 to-sky-800 p-4 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 rounded-full bg-cyan-400/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] sm:text-xs font-bold tracking-wide uppercase text-white border border-white/35 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-200" />
              <span>Government Field Inspection Squad &bull; Dinas SDA DKI Jakarta</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
              Inspector Portal &bull; {currentUser?.name || 'Inspector'}
            </h1>
            <p className="text-xs sm:text-sm text-cyan-50 font-medium max-w-2xl leading-relaxed drop-shadow-xs">
              Verify citizen reports dispatched by Admin, upload on-site verification evidence, and submit AI Vision analyses directly to the Admin Dashboard.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-md px-3.5 sm:px-4 py-2 sm:py-3 rounded-2xl border border-white/25 text-left sm:text-right">
              <div className="text-[10px] sm:text-[11px] text-cyan-200 font-mono uppercase">Jurisdiction &amp; Squad</div>
              <div className="text-sm sm:text-base font-bold text-white">
                {currentUser?.assignedDistricts?.join(' & ') || currentUser?.district || 'DKI Jakarta'}
              </div>
              <div className="text-[10px] sm:text-xs text-cyan-100 font-semibold">{currentUser?.title || 'Field Inspector'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Inspector Quick Stats Strip ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">Assigned Tasks</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-600">{assignedCount}</span>
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Pending field check</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">Verified &amp; Returned</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{completedCount}</span>
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Sent to Admin</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">My AI Submissions</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-sky-600">{myAiSubmissions.length}</span>
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Auto-routed to Admin</p>
        </div>

        <Link
          to="/ai-analysis"
          className="group bg-gradient-to-br from-cyan-500 to-sky-600 text-white rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-md hover:shadow-lg hover:shadow-sky-500/30 transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-cyan-100">AI Vision</span>
            <Sparkles className="w-4 h-4 text-cyan-200 group-hover:rotate-12 transition-transform" />
          </div>
          <div className="mt-1 sm:mt-2">
            <div className="text-xs sm:text-sm font-extrabold">Run AI Photo Analysis &rarr;</div>
            <p className="text-[10px] text-cyan-100 truncate">Submit findings to Admin</p>
          </div>
        </Link>
      </div>

      {/* ─── Assigned Inspection Tasks Queue ─── */}
      <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">Assigned Inspection &amp; Verification Tasks</h2>
            </div>
            <p className="text-xs text-slate-500">
              Field tasks and citizen reports assigned to {currentUser?.name} by Government Admin
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {['All', 'Assigned', 'Completed'].map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeFilter === filter
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-200 space-y-1.5">
            <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Inspection Tasks Assigned Yet</h3>
            <p className="text-xs text-slate-500">
              When Admin assigns a Citizen Report or Patrol to you, it will appear here with citizen evidence and instructions.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 hover:bg-slate-50 border border-slate-200/90 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 flex-1 min-w-0">
                  {task.citizenPhotoUrl && (
                    <img
                      src={task.citizenPhotoUrl}
                      alt="Citizen report evidence"
                      className="w-full sm:w-20 h-40 sm:h-20 object-cover rounded-xl border border-slate-300 shrink-0"
                    />
                  )}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-900">{task.id}</span>
                      {task.linkedReportId && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                          Citizen Report: {task.linkedReportId}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-cyan-100 text-cyan-800 border border-cyan-200">
                        {task.wellId}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          task.priority === 'Critical' || task.priority === 'High'
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {task.priority} Priority
                      </span>
                      {task.status === 'Completed' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified &amp; Sent to Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                          <Clock className="w-3 h-3" />
                          {task.status} &bull; Due {task.scheduledDate}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">{task.wellName}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                      <span>{task.location}</span>
                    </div>

                    {task.citizenDescription && (
                      <div className="text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
                        <strong>Citizen Report ({task.citizenReporterName}):</strong> &ldquo;{task.citizenDescription}&rdquo;
                      </div>
                    )}

                    {task.adminAiAnalysis && (
                      <div className="text-[11px] text-cyan-900 bg-cyan-50 p-2 rounded-xl border border-cyan-200">
                        <strong>Admin AI Pre-Screen:</strong> {task.adminAiAnalysis.classification} ({task.adminAiAnalysis.confidence}) &mdash; {task.adminAiAnalysis.detectedIssue}
                      </div>
                    )}

                    <p className="text-xs text-slate-600 italic bg-white/70 p-2 rounded-xl border border-slate-200/70">
                      Admin Instructions: &ldquo;{task.instructions}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                  {task.status !== 'Completed' ? (
                    <button
                      onClick={() => handleOpenInspectionModal(task)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white text-xs font-bold shadow-md transition-all active:scale-95"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      Inspect &amp; Verify Report
                    </button>
                  ) : (
                    <span className="text-xs text-emerald-700 font-bold">
                      {task.verificationResult?.isIssueConfirmed ? 'Issue Confirmed' : 'No Issue Found'}
                    </span>
                  )}

                  <Link
                    to="/ai-analysis"
                    className="inline-flex items-center gap-1 text-xs text-cyan-700 hover:text-cyan-800 font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Standalone AI Analysis
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── Official Inspection & Verification Modal ─── */}
      {selectedTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-7 space-y-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-teal-700 font-bold">
                  Field Verification &rarr; Return to Admin
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Verify {selectedTaskModal.wellName} ({selectedTaskModal.id})
                </h3>
              </div>
              <button
                onClick={() => setSelectedTaskModal(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            {submissionSuccess ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="text-base font-bold text-emerald-900">Verification Sent Back to Admin!</h4>
                <p className="text-xs text-emerald-700">
                  Your field inspection results, notes, and evidence photo are now awaiting Admin review &amp; technician dispatch.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitVerification} className="space-y-5 text-xs text-slate-700">
                {uploadError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Linked Citizen Photo Reference (if task originated from a citizen report) */}
                {selectedTaskModal.citizenPhotoUrl && (
                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-start gap-3">
                    <img
                      src={selectedTaskModal.citizenPhotoUrl}
                      alt="Citizen photo"
                      className="w-16 h-16 rounded-xl object-cover border border-amber-300 shrink-0"
                    />
                    <div className="space-y-1">
                      <span className="font-bold text-amber-900 block">
                        Citizen Evidence ({selectedTaskModal.citizenReporterName})
                      </span>
                      <p className="text-slate-700">{selectedTaskModal.citizenDescription}</p>
                    </div>
                  </div>
                )}

                {/* Verification Outcome Decision */}
                <div className="space-y-2">
                  <label className="block font-bold text-slate-900">Field Verification Result</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsIssueConfirmed(true);
                        setCondition('Visible Blockage');
                      }}
                      className={`p-3 rounded-2xl border text-left font-bold transition-all ${
                        isIssueConfirmed
                          ? 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-500/25'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                        <span>Issue Confirmed (Needs Repair)</span>
                      </div>
                      <p className="text-[11px] font-normal mt-1 text-slate-600">
                        Problem verified on site; recommend Admin assign Technician.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsIssueConfirmed(false);
                        setCondition('Clean & Clear');
                      }}
                      className={`p-3 rounded-2xl border text-left font-bold transition-all ${
                        !isIssueConfirmed
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/25'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>No Issue / False Alarm</span>
                      </div>
                      <p className="text-[11px] font-normal mt-1 text-slate-600">
                        Well is functional and clear; Admin can close report.
                      </p>
                    </button>
                  </div>
                </div>

                {/* 5-Point Standard Inspection Checklist */}
                <div className="space-y-2">
                  <label className="block font-bold text-slate-900">5-Point Physical Audit Checklist</label>
                  <div className="space-y-1.5 border border-slate-200 rounded-2xl p-3 bg-slate-50/50">
                    {[
                      { key: 'grateClear', label: '1. Inlet grate is unobstructed by solid waste or plastic litter' },
                      { key: 'siltAcceptable', label: '2. Sediment level is below 50% threshold in silt trap' },
                      { key: 'coverIntact', label: '3. Precast concrete cover rim shows zero structural cracks' },
                      { key: 'noPonding', label: '4. No standing water pool around surface perimeter' },
                      { key: 'sumpClean', label: '5. Chamber bottom gravel bed is clean & permeable' }
                    ].map((item) => (
                      <div
                        key={item.key}
                        onClick={() => setChecklist((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                        className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200/80 cursor-pointer hover:border-cyan-400 transition-all"
                      >
                        <span className="text-xs font-medium text-slate-800">{item.label}</span>
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-white ${
                            checklist[item.key] ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        >
                          {checklist[item.key] ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {isIssueConfirmed && (
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Observed Condition Category</label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                    >
                      <option value="Visible Blockage">Visible Blockage (Debris/Trash)</option>
                      <option value="Severe Sediment">Severe Sediment (&gt;75%)</option>
                      <option value="Moderate Sediment">Moderate Sediment (&lt;50%)</option>
                      <option value="Structural Damage">Structural Damage (Cracked Cover)</option>
                    </select>
                  </div>
                )}

                {/* Real Field Verification Photo Upload (Zero presets) */}
                <div className="space-y-2">
                  <label className="block font-semibold text-slate-700">
                    Upload Field Verification Photo <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 h-36 bg-slate-950 flex items-center justify-center">
                    {verificationPhotoUrl ? (
                      <>
                        <img
                          src={verificationPhotoUrl}
                          alt="Verification preview"
                          className="w-full h-full object-cover"
                        />
                        {photoMeta && (
                          <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-mono">
                            {photoMeta.fileName} &bull; {photoMeta.sizeKb} KB
                          </div>
                        )}
                      </>
                    ) : (
                      <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center gap-1.5 text-center p-4 text-slate-300 hover:bg-slate-900/70">
                        <ImageOff className="w-6 h-6 text-cyan-300" />
                        <span className="text-xs font-bold text-white">No Field Verification Photo Uploaded</span>
                        <span className="text-[11px] text-slate-400">Click to upload an on-site verification photograph</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleVerificationPhotoUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200">
                        <Upload className="w-3.5 h-3.5 text-cyan-600" />
                        <span>{verificationPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleVerificationPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {verificationPhotoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setVerificationPhotoUrl('');
                            setPhotoMeta(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 font-semibold text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Clear
                        </button>
                      )}
                    </div>

                    {(verificationPhotoUrl || selectedTaskModal.citizenPhotoUrl) && (
                      <button
                        type="button"
                        onClick={handleRunModalAi}
                        disabled={isRunningModalAi}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-bold text-xs"
                      >
                        {isRunningModalAi ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Run AI Vision Assist
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {modalAiResult && (
                    <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <StatusBadge status={modalAiResult.classification} size="xs" />
                        <span className="font-mono font-bold text-cyan-900">{modalAiResult.confidence}</span>
                      </div>
                      <div className="font-bold text-slate-900">{modalAiResult.detectedIssue}</div>
                      <p className="text-cyan-950">{modalAiResult.recommendation}</p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block mb-1 font-semibold text-slate-700">
                    Field Verification Notes for Admin <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Summarize field inspection findings, blockage severity, and recommended action..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    required
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTaskModal(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold shadow-md"
                  >
                    Submit Verification to Admin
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
