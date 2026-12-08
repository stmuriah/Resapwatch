import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Users,
  ClipboardCheck,
  Wrench,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MapPin,
  Upload,
  Eye,
  Check,
  X,
  Plus,
  Sparkles,
  UserPlus,
  Shield,
  ExternalLink,
  RefreshCw,
  ImageOff,
  Save,
  Trash2,
  FileCheck2
} from 'lucide-react';
import { USER_ROLES, ROLE_LABELS } from '../data/authDemoData';
import { compressUploadedImage, analyzeWellImage } from '../utils/visionAnalyzer';
import InteractiveMap from '../components/InteractiveMap';
import InspectionDetailModal from '../components/InspectionDetailModal';
import StatusBadge from '../components/StatusBadge';
import AIDisclaimer from '../components/AIDisclaimer';

export default function AdminDashboard() {
  const { currentUser, users, addUser } = useAuth();
  const {
    wells,
    inspections,
    aiAnalyses,
    maintenance,
    communityReports,
    patrolTasks,
    floodRiskZones,
    submitAiAnalysis,
    adminAssignTechnicianFromAi,
    adminMarkAiReviewed,
    saveReportAiAnalysis,
    adminAssignReportToInspector,
    adminAssignReportToTechnician,
    adminCloseVerifiedReport,
    rejectCommunityReport,
    addPatrolTask,
    adminApproveMaintenance,
    adminRequestRework
  } = useApp();

  // Dynamic role lists from registered system accounts
  const inspectors = users.filter((u) => u.role === USER_ROLES.INSPECTOR);
  const technicians = users.filter((u) => u.role === USER_ROLES.TECHNICIAN);

  const [activeTab, setActiveTab] = useState('community'); // 'community' | 'ai' | 'technician' | 'patrols' | 'users'
  const [aiFilter, setAiFilter] = useState('All');
  const [mapFilter, setMapFilter] = useState('All');
  const [selectedWellRecord, setSelectedWellRecord] = useState(null);

  // Admin Standalone AI Photo Analysis state
  const [adminPhotoPreview, setAdminPhotoPreview] = useState(null);
  const [adminPhotoMeta, setAdminPhotoMeta] = useState(null);
  const [adminAiError, setAdminAiError] = useState('');
  const [isAdminAnalyzing, setIsAdminAnalyzing] = useState(false);
  const [adminAiResult, setAdminAiResult] = useState(null);
  const [adminAiWellId, setAdminAiWellId] = useState('');
  const [adminAiLocation, setAdminAiLocation] = useState('');
  const [adminAiNotes, setAdminAiNotes] = useState('');
  const [adminAiSavedId, setAdminAiSavedId] = useState(null);

  // Citizen Report AI pre-screening loading state
  const [analyzingReportId, setAnalyzingReportId] = useState(null);
  const [reviewReportModal, setReviewReportModal] = useState(null);

  // Modal: Assign Citizen Report -> Inspector
  const [assignInspectorModal, setAssignInspectorModal] = useState(null);
  const [selectedInspectorId, setSelectedInspectorId] = useState(inspectors[0]?.id || 'USR-INS-01');
  const [inspectorPriority, setInspectorPriority] = useState('High');
  const [inspectorDispatchNotes, setInspectorDispatchNotes] = useState('');

  // Modal: Assign Technician (from Verified Citizen Report OR from AI Analysis)
  const [assignTechTarget, setAssignTechTarget] = useState(null); // { mode: 'report' | 'ai', item }
  const [selectedTechnicianId, setSelectedTechnicianId] = useState(technicians[0]?.id || 'USR-TEC-01');
  const [techPriority, setTechPriority] = useState('High');
  const [techTargetDate, setTechTargetDate] = useState(
    new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
  );
  const [techInstructions, setTechInstructions] = useState('');

  // Rework modal
  const [reworkModalOrder, setReworkModalOrder] = useState(null);
  const [reworkFeedback, setReworkFeedback] = useState('');

  // New Patrol modal
  const [newPatrolModal, setNewPatrolModal] = useState(false);
  const [patrolWellId, setPatrolWellId] = useState(wells[0]?.id || 'RW-JKT-001');
  const [patrolInspectorId, setPatrolInspectorId] = useState(inspectors[0]?.id || 'USR-INS-01');
  const [patrolPriority, setPatrolPriority] = useState('High');
  const [patrolInstructions, setPatrolInstructions] = useState('');

  // New User modal
  const [newUserModal, setNewUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: '',
    email: '',
    password: 'password123',
    role: USER_ROLES.INSPECTOR,
    title: 'Field Audit Officer',
    district: 'Jakarta Barat',
    phone: '+62 812-9999-0000'
  });

  // Summary counts
  const pendingReviewReports = communityReports.filter(
    (r) =>
      r.status === 'Pending Admin Review' ||
      r.status === 'Unverified' ||
      r.status === 'Inspector Verified - Pending Admin Decision'
  );
  const pendingInspectorAi = aiAnalyses.filter(
    (a) => a.sourceRole === 'inspector' && a.status === 'Pending Admin Review'
  );
  const pendingApprovals = maintenance.filter((m) => m.status === 'Pending Verification');
  const activePatrols = patrolTasks.filter(
    (p) => p.status === 'Assigned' || p.status === 'Scheduled' || p.status === 'In Progress'
  );
  const criticalWells = wells.filter((w) => w.priorityLevel === 'High' || w.currentCondition === 'Visible Blockage');
  const blockedWells = wells.filter((w) => w.currentCondition === 'Visible Blockage');
  const nominalWells = wells.filter(
    (w) => w.currentCondition === 'No Visible Blockage' || w.currentCondition === 'Clean & Clear'
  );
  const functionalPercent = Math.round(((wells.length - blockedWells.length) / (wells.length || 1)) * 100);

  const filteredMapWells = wells.filter((w) => {
    if (mapFilter === 'Blocked') return w.currentCondition === 'Visible Blockage';
    if (mapFilter === 'Critical') return w.priorityLevel === 'High';
    if (mapFilter === 'Clean') return w.currentCondition === 'No Visible Blockage' || w.currentCondition === 'Clean & Clear';
    return true;
  });

  const filteredAiAnalyses = aiAnalyses.filter((a) => {
    if (aiFilter === 'InspectorPending') return a.sourceRole === 'inspector' && a.status === 'Pending Admin Review';
    if (aiFilter === 'InspectorAll') return a.sourceRole === 'inspector';
    if (aiFilter === 'AdminAll') return a.sourceRole === 'admin';
    return true;
  });

  const handleSelectWell = (well) => {
    const match = inspections.find((ins) => ins.wellId === well.id);
    if (match) {
      setSelectedWellRecord({
        ...match,
        wellName: match.wellName || well.name,
        currentCondition: match.condition || well.currentCondition
      });
    } else {
      setSelectedWellRecord({
        id: `REC-${well.id}`,
        wellId: well.id,
        wellName: well.name,
        district: well.district,
        date: well.lastInspected,
        inspector: well.inspectorName || 'SDA Telemetry',
        result: well.currentCondition,
        currentCondition: well.currentCondition,
        confidence: 'Telemetry Node',
        notes: well.notes || 'Infiltration well node status nominal.',
        photoUrl: well.photoUrl || null,
        status: well.currentCondition === 'Visible Blockage' ? 'Requires Maintenance' : 'Normal'
      });
    }
  };

  // Standalone Admin AI Photo Handlers
  const handleAdminPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAdminAiError('');
    setAdminAiSavedId(null);

    try {
      const compressed = await compressUploadedImage(file);
      setAdminPhotoPreview(compressed.dataUrl);
      setAdminPhotoMeta({
        fileName: compressed.fileName,
        dimensions: `${compressed.width}x${compressed.height}`,
        sizeKb: compressed.fileSizeKb
      });
      setAdminAiResult(null);
      setAdminAiNotes('');
    } catch (err) {
      setAdminAiError(err.message || 'Failed to read uploaded image.');
    }
  };

  const handleRunAdminAi = async () => {
    if (!adminPhotoPreview) return;
    setIsAdminAnalyzing(true);
    setAdminAiError('');
    setAdminAiSavedId(null);

    try {
      const result = await analyzeWellImage(adminPhotoPreview);
      setAdminAiResult(result);
      setAdminAiNotes(result.notesDraft);
    } catch (err) {
      setAdminAiError(err.message || 'Failed to analyze image.');
    } finally {
      setIsAdminAnalyzing(false);
    }
  };

  const handleSaveAdminAi = (e) => {
    e.preventDefault();
    if (!adminAiResult || !adminPhotoPreview) return;

    const matchedWell = adminAiWellId ? wells.find((w) => w.id === adminAiWellId) : null;
    const saved = submitAiAnalysis({
      sourceRole: 'admin',
      submittedById: currentUser?.id || 'USR-ADM-01',
      submittedByName: currentUser?.name || 'Administrator',
      wellId: matchedWell?.id || '',
      wellName: matchedWell?.name || adminAiLocation || 'Admin Standalone Upload',
      district: matchedWell?.district || 'Jakarta Barat',
      locationLabel: adminAiLocation || matchedWell?.address || 'Standalone Admin Upload',
      photoUrl: adminPhotoPreview,
      detectedIssue: adminAiResult.detectedIssue,
      classification: adminAiResult.classification,
      severity: adminAiResult.severity,
      confidence: adminAiResult.confidence,
      confidenceScore: adminAiResult.confidenceScore,
      features: adminAiResult.features,
      recommendation: adminAiResult.recommendation,
      notes: adminAiNotes
    });

    setAdminAiSavedId(saved.id);
  };

  // Run AI Analysis on a Citizen Report Photo
  const handleAnalyzeCitizenReportPhoto = async (report) => {
    if (!report?.photoUrl) {
      alert('This report does not have an uploaded photo to analyze.');
      return;
    }
    setAnalyzingReportId(report.id);
    try {
      const result = await analyzeWellImage(report.photoUrl);
      saveReportAiAnalysis(report.id, result, currentUser);
      if (reviewReportModal?.id === report.id) {
        setReviewReportModal((prev) =>
          prev
            ? {
                ...prev,
                adminAiAnalysis: {
                  ...result,
                  analyzedBy: currentUser?.name || 'Administrator',
                  analyzedAt: 'Just now'
                }
              }
            : null
        );
      }
    } catch (err) {
      alert(err.message || 'Failed to analyze citizen photo.');
    } finally {
      setAnalyzingReportId(null);
    }
  };

  // Stage B -> C: Assign Citizen Report to Inspector
  const handleSubmitAssignInspector = (e) => {
    e.preventDefault();
    if (!assignInspectorModal) return;

    const chosenInspector = inspectors.find((i) => i.id === selectedInspectorId) || inspectors[0];
    adminAssignReportToInspector(assignInspectorModal.id, {
      inspectorId: chosenInspector?.id || 'USR-INS-01',
      inspectorName: chosenInspector?.name || 'Siti Rahmawati',
      priority: inspectorPriority,
      adminNotes:
        inspectorDispatchNotes ||
        `Field inspection assigned by Admin to verify citizen report (${assignInspectorModal.id}).`,
      adminName: currentUser?.name
    });

    setAssignInspectorModal(null);
    setReviewReportModal(null);
    setInspectorDispatchNotes('');
  };

  // Stage D -> E OR Inspector/Admin AI -> Technician
  const handleSubmitAssignTechnician = (e) => {
    e.preventDefault();
    if (!assignTechTarget) return;

    const chosenTech = technicians.find((t) => t.id === selectedTechnicianId) || technicians[0];
    const payload = {
      technicianId: chosenTech?.id || 'USR-TEC-01',
      technicianName: chosenTech?.name || 'Rahmat Hidayat',
      assignedTeam: chosenTech?.teamName || chosenTech?.department || 'Unit Reaksi Cepat (URC) SDA',
      priority: techPriority,
      targetCompletion: techTargetDate,
      instructions: techInstructions,
      adminName: currentUser?.name
    };

    if (assignTechTarget.mode === 'report') {
      adminAssignReportToTechnician(assignTechTarget.item.id, payload);
    } else if (assignTechTarget.mode === 'ai') {
      adminAssignTechnicianFromAi(assignTechTarget.item.id, payload);
    }

    setAssignTechTarget(null);
    setReviewReportModal(null);
    setTechInstructions('');
  };

  const handleRejectReport = (reportId) => {
    const reason = prompt('Please enter the reason for rejecting this report:');
    if (reason) {
      rejectCommunityReport(reportId, reason);
      setReviewReportModal(null);
    }
  };

  const handleCloseVerifiedReport = (reportId) => {
    const notes = prompt('Enter closing resolution notes (optional):') || 'Closed after Inspector verification.';
    adminCloseVerifiedReport(reportId, notes, currentUser?.name);
    setReviewReportModal(null);
  };

  // Technician Work Approval
  const handleApproveWork = (orderId) => {
    if (window.confirm('Approve this technician maintenance work and mark the well & report as Completed?')) {
      adminApproveMaintenance(orderId);
    }
  };

  const handleSubmitRework = (e) => {
    e.preventDefault();
    if (!reworkModalOrder) return;
    adminRequestRework(reworkModalOrder.id, reworkFeedback);
    setReworkModalOrder(null);
    setReworkFeedback('');
  };

  // Patrol Scheduling
  const handleCreatePatrol = (e) => {
    e.preventDefault();
    const targetWell = wells.find((w) => w.id === patrolWellId) || wells[0];
    const chosenInspector = inspectors.find((i) => i.id === patrolInspectorId) || inspectors[0];

    addPatrolTask({
      wellId: targetWell.id,
      wellName: targetWell.name,
      district: targetWell.district,
      location: `${targetWell.name}, ${targetWell.district}`,
      inspectorId: chosenInspector?.id || 'USR-INS-01',
      inspectorName: chosenInspector?.name || 'Siti Rahmawati',
      assignedInspector: chosenInspector?.name || 'Siti Rahmawati',
      priority: patrolPriority,
      instructions: patrolInstructions || 'Conduct 5-point intake audit and upload field verification photo.',
      scheduledDate: new Date().toISOString().split('T')[0]
    });

    setNewPatrolModal(false);
    setPatrolInstructions('');
  };

  // Add User
  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!newUserData.name || !newUserData.email) return;

    addUser({
      id: `USR-${newUserData.role.toUpperCase()}-${Date.now().toString().slice(-4)}`,
      name: newUserData.name,
      email: newUserData.email,
      password: newUserData.password,
      role: newUserData.role,
      title: newUserData.title,
      district: newUserData.district,
      phone: newUserData.phone,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${newUserData.email}`
    });

    setNewUserModal(false);
    setNewUserData({
      name: '',
      email: '',
      password: 'password123',
      role: USER_ROLES.INSPECTOR,
      title: 'Field Audit Officer',
      district: 'Jakarta Barat',
      phone: '+62 812-9999-0000'
    });
  };

  const getReportStatusBadgeClass = (status) => {
    if (status === 'Pending Admin Review' || status === 'Unverified') {
      return 'bg-amber-100 text-amber-900 border border-amber-300';
    }
    if (status === 'Assigned to Inspector') {
      return 'bg-cyan-100 text-cyan-900 border border-cyan-300';
    }
    if (status === 'Inspector Verified - Pending Admin Decision') {
      return 'bg-indigo-100 text-indigo-900 border border-indigo-300 animate-pulse';
    }
    if (status === 'Assigned to Technician' || status === 'Under Repair') {
      return 'bg-sky-100 text-sky-900 border border-sky-300';
    }
    if (status === 'Repair Submitted - Pending Admin Verification') {
      return 'bg-purple-100 text-purple-900 border border-purple-300';
    }
    if (status === 'Rework Requested' || status === 'Rejected') {
      return 'bg-rose-100 text-rose-900 border border-rose-300';
    }
    if (status === 'Completed' || status === 'Resolved') {
      return 'bg-emerald-100 text-emerald-900 border border-emerald-300';
    }
    return 'bg-slate-100 text-slate-800 border border-slate-200';
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* ─── Hero Admin Banner ─── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#082b52] via-[#0f447d] to-[#0a3563] p-4 sm:p-8 text-white shadow-2xl border border-sky-400/30">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 rounded-full bg-cyan-400/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] sm:text-xs font-bold tracking-wide uppercase text-white border border-white/35 shadow-xs">
              <Shield className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>Central Government Administration &bull; DKI Jakarta Command Hub</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
              Administrator Control Center &bull; {currentUser?.name || 'Administrator'}
            </h1>
            <p className="text-xs sm:text-sm text-cyan-100 font-medium max-w-2xl leading-relaxed drop-shadow-xs">
              Analyze well photos with AI Vision, triage citizen reports to field inspectors, dispatch verified repairs to technicians, and monitor completion.
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-col sm:flex-row w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('ai')}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 hover:from-cyan-400 hover:to-sky-500 text-white font-extrabold text-xs shadow-lg shadow-cyan-600/30 transition-all flex items-center justify-center gap-1.5 border border-white/30 active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Photo Analysis</span>
            </button>
            <button
              onClick={() => setNewPatrolModal(true)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-extrabold text-xs shadow-lg transition-all flex items-center justify-center gap-1.5 border border-white/30 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Patrol</span>
            </button>
            <button
              onClick={() => setNewUserModal(true)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-extrabold text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-1.5 border border-white/30 active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add User</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── High-Level Command Metrics ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div
          onClick={() => setActiveTab('community')}
          className={`cursor-pointer rounded-xl sm:rounded-2xl p-3 sm:p-4 border transition-all shadow-md ${
            pendingReviewReports.length > 0
              ? 'bg-amber-50/90 border-amber-300 ring-2 ring-amber-400/30'
              : 'bg-white/90 border-slate-200'
          }`}
        >
          <div className="text-[10px] sm:text-xs font-semibold text-amber-800 uppercase tracking-wider flex items-center justify-between">
            <span className="truncate">Citizen Queue</span>
            {pendingReviewReports.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
            )}
          </div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-700">{pendingReviewReports.length}</span>
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-amber-800 font-medium mt-1 truncate">
            {communityReports.length} total citizen reports
          </p>
        </div>

        <div
          onClick={() => setActiveTab('ai')}
          className={`cursor-pointer rounded-xl sm:rounded-2xl p-3 sm:p-4 border transition-all shadow-md ${
            pendingInspectorAi.length > 0
              ? 'bg-cyan-50/90 border-cyan-300 ring-2 ring-cyan-400/30'
              : 'bg-white/90 border-slate-200'
          }`}
        >
          <div className="text-[10px] sm:text-xs font-semibold text-cyan-800 uppercase tracking-wider flex items-center justify-between">
            <span className="truncate">AI Vision Queue</span>
            {pendingInspectorAi.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping shrink-0" />
            )}
          </div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-cyan-700">{aiAnalyses.length}</span>
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-600 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-cyan-800 font-medium mt-1 truncate">
            {pendingInspectorAi.length} from inspector pending
          </p>
        </div>

        <div
          onClick={() => setActiveTab('technician')}
          className={`cursor-pointer rounded-xl sm:rounded-2xl p-3 sm:p-4 border transition-all shadow-md ${
            pendingApprovals.length > 0
              ? 'bg-indigo-50/90 border-indigo-300 ring-2 ring-indigo-400/30'
              : 'bg-white/90 border-slate-200'
          }`}
        >
          <div className="text-[10px] sm:text-xs font-semibold text-indigo-800 uppercase tracking-wider flex items-center justify-between">
            <span className="truncate">Tech Approvals</span>
            {pendingApprovals.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
            )}
          </div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-indigo-700">{pendingApprovals.length}</span>
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-indigo-800 font-medium mt-1 truncate">
            {maintenance.length} total repair orders
          </p>
        </div>

        <div
          onClick={() => setActiveTab('patrols')}
          className="cursor-pointer bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-md hover:border-cyan-400 transition-all"
        >
          <div className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
            Active Patrols
          </div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-800">{activePatrols.length}</span>
            <ClipboardCheck className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-600 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">
            {users.length} active system accounts
          </p>
        </div>
      </div>

      {/* ─── Central GIS Telemetry & Spatial Monitoring Matrix ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white/95 rounded-3xl p-5 border border-slate-200/90 shadow-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-100 text-cyan-700 shadow-xs">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  DKI Jakarta Infiltration Well Spatial Telemetry
                </h2>
                <p className="text-[11px] text-slate-500">
                  Interactive GIS grid &bull; Click any marker to view node telemetry and inspection records
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
                {[
                  { id: 'All', label: `All (${wells.length})` },
                  { id: 'Blocked', label: `Blocked (${blockedWells.length})` },
                  { id: 'Critical', label: `Critical (${criticalWells.length})` },
                  { id: 'Clean', label: `Clean (${nominalWells.length})` }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setMapFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      mapFilter === f.id
                        ? 'bg-white text-slate-900 shadow-xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <Link
                to="/map"
                className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 hover:text-cyan-800 bg-cyan-50 hover:bg-cyan-100 px-3 py-1.5 rounded-xl border border-cyan-200 transition-colors shrink-0"
              >
                <span>Fullscreen GIS</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner">
            <InteractiveMap
              wells={filteredMapWells}
              floodZones={floodRiskZones}
              height="390px"
              onSelectWell={handleSelectWell}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 pt-1 font-medium flex-wrap gap-2">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>Normal / Clean</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span>Unclear / Recheck</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
                <span>Visible Blockage</span>
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              Basin: Ciliwung &bull; Pesanggrahan &bull; Sunter &bull; Angke
            </span>
          </div>
        </div>

        {/* Right: Operational Telemetry & Quick Action Center */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white/95 rounded-3xl p-5 border border-slate-200/90 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-cyan-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  DKI Basin Drainage Health
                </h3>
              </div>
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Live Status
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-700">Functional Infiltration Rate</span>
                <span className="font-extrabold text-emerald-600 font-mono">{functionalPercent}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-700"
                  style={{ width: `${functionalPercent}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {nominalWells.length} of {wells.length} wells operating without visible surface blockage.
              </p>
            </div>

            {blockedWells.length > 0 && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-900 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold text-rose-800">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{blockedWells.length} Intake Blockages Active</span>
                </div>
                <p className="text-[11px] text-rose-700 leading-snug">
                  Field inspection and desilting recommended for high-risk corridors.
                </p>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Workflow Quick Jump
              </span>

              <button
                onClick={() => setActiveTab('community')}
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 text-amber-900 text-left text-xs transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-bold">Citizen Report Workflow</span>
                </div>
                <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                  {pendingReviewReports.length} Actionable
                </span>
              </button>

              <button
                onClick={() => setActiveTab('ai')}
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-cyan-200 bg-cyan-50/70 hover:bg-cyan-100/70 text-cyan-900 text-left text-xs transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-cyan-600 shrink-0" />
                  <span className="font-bold">AI Vision &amp; Inspector Results</span>
                </div>
                <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-full bg-cyan-200 text-cyan-900">
                  {pendingInspectorAi.length} Pending
                </span>
              </button>

              <button
                onClick={() => setActiveTab('technician')}
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/70 text-indigo-900 text-left text-xs transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="font-bold">Technician Sign-off Queue</span>
                </div>
                <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-full bg-indigo-200 text-indigo-900">
                  {pendingApprovals.length} Review
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Navigation Tabs ─── */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          {
            id: 'community',
            label: 'Citizen Reports Workflow',
            badge: pendingReviewReports.length,
            badgeColor: 'bg-amber-500 text-white'
          },
          {
            id: 'ai',
            label: 'AI Photo Analysis & Inspector AI',
            badge: pendingInspectorAi.length > 0 ? pendingInspectorAi.length : aiAnalyses.length,
            badgeColor: pendingInspectorAi.length > 0 ? 'bg-cyan-600 text-white animate-pulse' : 'bg-cyan-100 text-cyan-800'
          },
          {
            id: 'technician',
            label: 'Technician Work Sign-off',
            badge: pendingApprovals.length,
            badgeColor: 'bg-indigo-600 text-white'
          },
          {
            id: 'patrols',
            label: 'Patrol Schedules & Dispatch',
            badge: activePatrols.length,
            badgeColor: 'bg-sky-600 text-white'
          },
          {
            id: 'users',
            label: 'User & Role Management',
            badge: users.length,
            badgeColor: 'bg-slate-200 text-slate-700'
          }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white/80 text-slate-600 hover:bg-white hover:text-slate-900 border border-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge > 0 && (
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-extrabold ${tab.badgeColor}`}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ─── TAB 1: STRICT CITIZEN -> ADMIN -> INSPECTOR -> ADMIN -> TECHNICIAN WORKFLOW ─── */}
      {activeTab === 'community' && (
        <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Citizen Hazard Reports Queue</h2>
              <p className="text-xs text-slate-500">
                Strict Governance Pipeline: Citizen Submission &rarr; Admin Review &amp; AI Assist &rarr; Inspector Field Verification &rarr; Admin Decision &rarr; Technician Repair.
              </p>
            </div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
              {pendingReviewReports.length} requiring admin action
            </span>
          </div>

          {communityReports.length === 0 ? (
            <div className="text-center py-14 rounded-2xl border-2 border-dashed border-slate-200 space-y-2">
              <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700">No Citizen Reports Submitted Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                When a Citizen submits a report with an uploaded evidence photo, it will appear here for Admin review, AI photo analysis, and Inspector dispatch.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {communityReports.map((report) => {
                const isInitialPending = report.status === 'Pending Admin Review' || report.status === 'Unverified';
                const isInspectorVerified = report.status === 'Inspector Verified - Pending Admin Decision';

                return (
                  <div
                    key={report.id}
                    className={`p-5 rounded-3xl border transition-all space-y-4 ${
                      isInspectorVerified
                        ? 'bg-indigo-50/50 border-indigo-300 ring-2 ring-indigo-400/20 shadow-md'
                        : isInitialPending
                        ? 'bg-amber-50/50 border-amber-300/80 shadow-sm'
                        : 'bg-slate-50/80 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 sm:gap-5">
                      <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 flex-1 min-w-0">
                        {report.photoUrl ? (
                          <img
                            src={report.photoUrl}
                            alt="Citizen report evidence"
                            className="w-full sm:w-24 h-44 sm:h-24 object-cover rounded-2xl border border-slate-300 shadow-xs shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-dashed border-slate-300 bg-slate-100 flex flex-col items-center justify-center text-[10px] text-slate-400 shrink-0 p-2 text-center">
                            <ImageOff className="w-5 h-5 mb-1" />
                            No Photo
                          </div>
                        )}

                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-slate-900">{report.id}</span>
                            <span className="text-slate-300">&bull;</span>
                            <span className="text-xs font-semibold text-slate-700">{report.reporterName || report.userName}</span>
                            <span className="text-slate-400 font-mono text-[11px]">({report.reporterEmail || report.userEmail})</span>
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${getReportStatusBadgeClass(report.status)}`}>
                              {report.status}
                            </span>
                          </div>

                          <h3 className="text-sm font-bold text-slate-900">
                            {report.issueType} &bull; <span className="text-xs font-semibold text-rose-700">{report.urgency || report.urgencyLevel || 'High'} Urgency</span>
                          </h3>
                          <div className="flex items-center gap-1.5 text-xs text-slate-600 flex-wrap">
                            <MapPin className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                            <span>{report.address || report.locationAddress}, {report.subdistrict ? `${report.subdistrict}, ` : ''}{report.district}</span>
                            <span className="text-slate-400">&bull;</span>
                            <span className="font-mono text-slate-500">{report.timestamp || report.submittedAt}</span>
                          </div>

                          <p className="text-xs text-slate-700 bg-white/90 p-2.5 rounded-xl border border-slate-200/70 leading-relaxed">
                            &ldquo;{report.description}&rdquo;
                          </p>

                          {/* AI Vision Assist Result (if Admin already ran AI on this report) */}
                          {report.adminAiAnalysis && (
                            <div className="p-3 rounded-2xl bg-cyan-50 border border-cyan-200 text-xs space-y-1.5">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="font-bold text-cyan-900 flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-cyan-700" />
                                  AI Vision Analysis (Decision Support Only):
                                </span>
                                <div className="flex items-center gap-2">
                                  <StatusBadge status={report.adminAiAnalysis.classification} size="xs" />
                                  <span className="font-mono font-bold text-cyan-900">{report.adminAiAnalysis.confidence}</span>
                                </div>
                              </div>
                              <div className="font-semibold text-slate-800">{report.adminAiAnalysis.detectedIssue}</div>
                              <p className="text-[11px] text-cyan-900">{report.adminAiAnalysis.recommendation}</p>
                            </div>
                          )}

                          {/* Inspector Field Verification Result (when Inspector returns findings to Admin) */}
                          {report.inspectorVerification && (
                            <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs space-y-2">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                                  <ClipboardCheck className="w-4 h-4 text-indigo-700" />
                                  Inspector Verification Result ({report.inspectorVerification.inspectorName})
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    report.inspectorVerification.isIssueConfirmed
                                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                      : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  }`}
                                >
                                  {report.inspectorVerification.isIssueConfirmed ? 'Issue Confirmed — Repair Needed' : 'No Issue Found'}
                                </span>
                              </div>
                              <div className="flex items-start gap-3">
                                {report.inspectorVerification.photoUrl && (
                                  <img
                                    src={report.inspectorVerification.photoUrl}
                                    alt="Inspector verification"
                                    className="w-16 h-16 rounded-xl object-cover border border-indigo-300 shrink-0"
                                  />
                                )}
                                <div className="space-y-1">
                                  <div className="font-semibold text-slate-800">
                                    Condition: {report.inspectorVerification.condition}
                                  </div>
                                  <p className="text-slate-700">{report.inspectorVerification.notes}</p>
                                  <div className="text-[10px] font-mono text-indigo-700">
                                    Verified at: {report.inspectorVerification.submittedAt}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {report.adminNotes && (
                            <div className="text-[11px] text-slate-700 bg-white/80 p-2 rounded-xl border border-slate-200 font-medium">
                              <strong>Admin Log:</strong> {report.adminNotes}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Stage-appropriate Actions (Strictly NO Citizen -> Technician bypass) */}
                      <div className="flex flex-col gap-2 shrink-0 w-full lg:w-auto lg:min-w-[210px]">
                        <button
                          onClick={() => setReviewReportModal(report)}
                          className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect Full Details
                        </button>

                        {report.photoUrl && isInitialPending && (
                          <button
                            onClick={() => handleAnalyzeCitizenReportPhoto(report)}
                            disabled={analyzingReportId === report.id}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
                          >
                            {analyzingReportId === report.id ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                Analyzing Photo...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                {report.adminAiAnalysis ? 'Re-Analyze Citizen Photo' : 'Analyze Photo with AI'}
                              </>
                            )}
                          </button>
                        )}

                        {isInitialPending && (
                          <>
                            <button
                              onClick={() => {
                                setAssignInspectorModal(report);
                                setSelectedInspectorId(inspectors[0]?.id || 'USR-INS-01');
                                setInspectorPriority(report.urgency || 'High');
                                setInspectorDispatchNotes(
                                  report.adminAiAnalysis
                                    ? `Verify on site. AI pre-screen: ${report.adminAiAnalysis.classification} (${report.adminAiAnalysis.confidence}) - ${report.adminAiAnalysis.detectedIssue}.`
                                    : ''
                                );
                              }}
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              Assign to Inspector
                            </button>
                            <button
                              onClick={() => handleRejectReport(report.id)}
                              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                            >
                              <X className="w-3.5 h-3.5" />
                              Reject Report
                            </button>
                          </>
                        )}

                        {isInspectorVerified && (
                          <>
                            <button
                              onClick={() => {
                                setAssignTechTarget({ mode: 'report', item: report });
                                setSelectedTechnicianId(technicians[0]?.id || 'USR-TEC-01');
                                setTechPriority(report.urgency || 'High');
                                setTechInstructions(
                                  `Verified by ${report.inspectorVerification?.inspectorName}: ${report.inspectorVerification?.notes || report.description}`
                                );
                              }}
                              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              Assign to Technician
                            </button>
                            <button
                              onClick={() => handleCloseVerifiedReport(report.id)}
                              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Close (No Repair Needed)
                            </button>
                          </>
                        )}

                        {report.linkedMaintenanceId && (
                          <button
                            onClick={() => setActiveTab('technician')}
                            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] flex items-center justify-center gap-1"
                          >
                            <Wrench className="w-3 h-3" />
                            View Order {report.linkedMaintenanceId}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 2: ADMIN AI PHOTO ANALYSIS & INSPECTOR AI RESULTS ─── */}
      {activeTab === 'ai' && (
        <div className="space-y-6">
          {/* Standalone Admin AI Photo Analysis Workspace */}
          <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-cyan-600" />
                  <h2 className="text-lg font-bold text-slate-900">Admin Standalone AI Photo Analysis</h2>
                </div>
                <p className="text-xs text-slate-500">
                  Upload any well photo directly from your device to run AI Vision Analysis independently (no prior Citizen or Inspector report required).
                </p>
              </div>
              <AIDisclaimer />
            </div>

            {adminAiError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{adminAiError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Photo Upload & Preview */}
              <div className="lg:col-span-6 space-y-3">
                <div className="relative rounded-2xl overflow-hidden aspect-16/10 bg-slate-950 border border-slate-200 flex items-center justify-center shadow-inner">
                  {adminPhotoPreview ? (
                    <>
                      <img src={adminPhotoPreview} alt="Admin upload preview" className="w-full h-full object-cover" />
                      {adminPhotoMeta && (
                        <div className="absolute bottom-2 right-2 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-mono">
                          {adminPhotoMeta.dimensions} &bull; {adminPhotoMeta.sizeKb} KB
                        </div>
                      )}
                    </>
                  ) : (
                    <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-300 hover:bg-slate-900/70 transition-colors">
                      <ImageOff className="w-8 h-8 text-cyan-300" />
                      <span className="text-sm font-bold text-white">No Photo Uploaded Yet</span>
                      <span className="text-xs text-slate-400 max-w-xs">
                        Click to upload an infiltration well photo from your device to preview and run AI Vision Analysis.
                      </span>
                      <input type="file" accept="image/*" onChange={handleAdminPhotoUpload} className="hidden" />
                    </label>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-2 border border-slate-200">
                      <Upload className="w-4 h-4 text-cyan-600" />
                      <span>{adminPhotoPreview ? 'Change Photo' : 'Upload Photo'}</span>
                      <input type="file" accept="image/*" onChange={handleAdminPhotoUpload} className="hidden" />
                    </label>
                    {adminPhotoPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setAdminPhotoPreview(null);
                          setAdminPhotoMeta(null);
                          setAdminAiResult(null);
                          setAdminAiSavedId(null);
                        }}
                        className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleRunAdminAi}
                    disabled={!adminPhotoPreview || isAdminAnalyzing}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-700 hover:to-sky-700 text-white font-bold text-xs shadow-md flex items-center gap-2 disabled:opacity-50"
                  >
                    {isAdminAnalyzing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Analyzing Image...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Analyze Image</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right: Real AI Result & Save/Dispatch */}
              <div className="lg:col-span-6">
                {adminAiResult ? (
                  <form onSubmit={handleSaveAdminAi} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">AI Analysis Result</span>
                        <div className="flex items-center gap-2 mt-1">
                          <StatusBadge status={adminAiResult.classification} />
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                            Severity: {adminAiResult.severity}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">Confidence Score</span>
                        <span className="font-mono font-extrabold text-xl text-slate-900">{adminAiResult.confidence}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Detected Issue Type</span>
                      <p className="text-sm font-bold text-slate-900">{adminAiResult.detectedIssue}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-700 block">Detected Optical Features:</span>
                      <ul className="space-y-1 text-slate-700">
                        {adminAiResult.features.map((f, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-600 mt-1.5 shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-950">
                      <strong className="block text-[10px] uppercase text-cyan-800 mb-0.5">Recommended Action:</strong>
                      {adminAiResult.recommendation}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Link Well (Optional)</label>
                        <select
                          value={adminAiWellId}
                          onChange={(e) => setAdminAiWellId(e.target.value)}
                          className="w-full p-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs"
                        >
                          <option value="">-- Standalone Location --</option>
                          {wells.map((w) => (
                            <option key={w.id} value={w.id}>{w.id} &bull; {w.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Location Reference</label>
                        <input
                          type="text"
                          value={adminAiLocation}
                          onChange={(e) => setAdminAiLocation(e.target.value)}
                          placeholder="e.g. Jl. Sudirman Corridor"
                          className="w-full p-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Admin Notes</label>
                      <textarea
                        rows={2}
                        value={adminAiNotes}
                        onChange={(e) => setAdminAiNotes(e.target.value)}
                        className="w-full p-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="submit"
                        disabled={!!adminAiSavedId}
                        className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm ${
                          adminAiSavedId
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        {adminAiSavedId ? (
                          <>
                            <Check className="w-4 h-4" />
                            Saved ({adminAiSavedId})
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            Save Analysis Result
                          </>
                        )}
                      </button>

                      {adminAiSavedId && (
                        <button
                          type="button"
                          onClick={() => {
                            const savedItem = aiAnalyses.find((a) => a.id === adminAiSavedId);
                            if (savedItem) {
                              setAssignTechTarget({ mode: 'ai', item: savedItem });
                              setSelectedTechnicianId(technicians[0]?.id || 'USR-TEC-01');
                              setTechPriority(savedItem.severity === 'High' ? 'High' : 'Medium');
                              setTechInstructions(savedItem.recommendation);
                            }
                          }}
                          className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
                        >
                          <Wrench className="w-4 h-4" />
                          Assign to Technician
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  <div className="h-full min-h-[240px] rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-500 space-y-2">
                    <Eye className="w-8 h-8 text-cyan-500" />
                    <div className="font-bold text-slate-800 text-sm">
                      {adminPhotoPreview ? 'Photo Ready for AI Analysis' : 'No Analysis Run Yet'}
                    </div>
                    <p className="max-w-xs">
                      {adminPhotoPreview
                        ? 'Click "Analyze Image" to view detected issue, category, confidence score, and recommended action.'
                        : 'Upload a well photo on the left, preview it, and click "Analyze Image".'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Saved AI Analyses Repository (Includes Inspector AI submissions + Admin analyses) */}
          <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Saved AI Analyses &amp; Inspector Submissions
                </h2>
                <p className="text-xs text-slate-500">
                  Review Inspector AI findings and Admin analyses. Dispatch repair tasks directly to Technicians from verified AI results.
                </p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold flex-wrap">
                {[
                  { id: 'All', label: `All (${aiAnalyses.length})` },
                  { id: 'InspectorPending', label: `Inspector Pending (${pendingInspectorAi.length})` },
                  { id: 'InspectorAll', label: 'From Inspectors' },
                  { id: 'AdminAll', label: 'Admin Analyses' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setAiFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      aiFilter === f.id ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredAiAnalyses.length === 0 ? (
              <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-200 space-y-2">
                <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-700">No AI Analysis Records Available</div>
                <p className="text-xs text-slate-500">
                  When Inspectors submit AI Vision findings or when Admin analyzes &amp; saves photos above, they will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredAiAnalyses.map((item) => (
                  <div
                    key={item.id}
                    className={`p-5 rounded-3xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${
                      item.sourceRole === 'inspector' && item.status === 'Pending Admin Review'
                        ? 'bg-cyan-50/60 border-cyan-300 ring-2 ring-cyan-400/20 shadow-sm'
                        : 'bg-slate-50/80 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 flex-1 min-w-0">
                      <img
                        src={item.photoUrl}
                        alt={item.detectedIssue}
                        className="w-full sm:w-24 h-44 sm:h-24 rounded-2xl object-cover border border-slate-300 shrink-0"
                      />
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-900">{item.id}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              item.sourceRole === 'inspector'
                                ? 'bg-cyan-100 text-cyan-800 border border-cyan-300'
                                : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                            }`}
                          >
                            {item.sourceRole === 'inspector' ? 'Inspector AI Submission' : 'Admin AI Analysis'}
                          </span>
                          <StatusBadge status={item.classification} size="xs" />
                          <span className="font-mono text-[11px] font-bold text-slate-800 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                            Confidence: {item.confidence}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                            {item.status}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900">{item.detectedIssue}</h3>
                        <div className="text-xs text-slate-600">
                          Submitted by <strong>{item.submittedByName}</strong> &bull; {item.wellName} ({item.district}) &bull;{' '}
                          <span className="font-mono">{item.createdAt}</span>
                        </div>

                        {item.recommendation && (
                          <div className="text-xs text-cyan-950 bg-white p-2.5 rounded-xl border border-slate-200">
                            <strong>Recommendation:</strong> {item.recommendation}
                          </div>
                        )}
                        {item.notes && (
                          <div className="text-[11px] text-slate-600 italic">Notes: &ldquo;{item.notes}&rdquo;</div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 shrink-0 w-full lg:w-auto lg:min-w-[200px]">
                      {!item.linkedMaintenanceId && item.status !== 'Reviewed - No Action Needed' ? (
                        <>
                          <button
                            onClick={() => {
                              setAssignTechTarget({ mode: 'ai', item });
                              setSelectedTechnicianId(technicians[0]?.id || 'USR-TEC-01');
                              setTechPriority(item.severity === 'High' ? 'High' : 'Medium');
                              setTechInstructions(item.recommendation || item.notes || '');
                            }}
                            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            Assign Repair to Technician
                          </button>
                          <button
                            onClick={() => adminMarkAiReviewed(item.id, 'Reviewed by Admin; no repair dispatch needed.', currentUser?.name)}
                            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs flex items-center justify-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Mark Reviewed
                          </button>
                        </>
                      ) : item.linkedMaintenanceId ? (
                        <button
                          onClick={() => setActiveTab('technician')}
                          className="px-4 py-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          Track Order {item.linkedMaintenanceId}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700 text-center py-2">Reviewed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 3: TECHNICIAN WORK SIGN-OFF & REWORK QUEUE ─── */}
      {activeTab === 'technician' && (
        <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Technician Work Verification Queue</h2>
              <p className="text-xs text-slate-500">
                Monitor technician progress and audit uploaded before/after photos. Approve to restore well status or request rework.
              </p>
            </div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
              {pendingApprovals.length} orders awaiting verification
            </span>
          </div>

          {maintenance.length === 0 ? (
            <div className="text-center py-14 rounded-2xl border-2 border-dashed border-slate-200 space-y-2">
              <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700">No Technician Work Orders Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Assign repair tasks to Technicians after Inspector verification of a Citizen Report or from a saved AI Vision Analysis.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {maintenance.map((order) => (
                <div
                  key={order.id}
                  className={`p-6 rounded-3xl border transition-all ${
                    order.status === 'Pending Verification'
                      ? 'bg-indigo-50/50 border-indigo-300 ring-2 ring-indigo-400/20 shadow-md'
                      : order.status === 'Rework Requested'
                      ? 'bg-rose-50/50 border-rose-300'
                      : 'bg-slate-50/80 border-slate-200'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row gap-6">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-slate-900">{order.id}</span>
                        <span className="text-slate-300">&bull;</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-cyan-100 text-cyan-800">
                          {order.wellId}
                        </span>
                        {order.linkedReportId && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                            Citizen Report: {order.linkedReportId}
                          </span>
                        )}
                        {order.linkedAiAnalysisId && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 text-sky-800">
                            AI Ref: {order.linkedAiAnalysisId}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            order.status === 'Pending Verification'
                              ? 'bg-indigo-100 text-indigo-800 border border-indigo-300 animate-pulse'
                              : order.status === 'Rework Requested'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : order.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900">
                        {order.wellName} &bull; <span className="text-slate-600 font-normal">{order.issueDescription}</span>
                      </h3>

                      <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                        <div>Lead Tech: <strong className="text-slate-800">{order.leadTechnician}</strong></div>
                        <div>Squad: <strong className="text-slate-800">{order.assignedTeam}</strong></div>
                        <div>Progress: <strong className="text-emerald-700">{order.progressPercent}%</strong></div>
                      </div>

                      {order.resolutionNotes && (
                        <div className="p-3 rounded-2xl bg-white border border-slate-200 text-xs text-slate-700">
                          <span className="font-bold block text-slate-900 mb-0.5">Technician Resolution Notes:</span>
                          {order.resolutionNotes}
                        </div>
                      )}

                      <div className="space-y-1 pt-1">
                        <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Activity Log</span>
                        {order.activityLog?.slice(-3).map((log, i) => (
                          <div key={i} className="text-[11px] text-slate-600 flex items-center gap-2">
                            <span className="font-mono text-slate-400 shrink-0">{log.time}</span>
                            <span>&bull;</span>
                            <span className="truncate">{log.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Before & After Photos (No demo fallback!) */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1 font-bold">
                          Before Photo
                        </span>
                        <div className="w-28 h-28 rounded-2xl overflow-hidden border border-slate-300 shadow-xs bg-slate-100">
                          {order.beforePhoto ? (
                            <img src={order.beforePhoto} alt="Before repair" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 p-2 text-center">
                              No before photo
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-mono text-emerald-700 uppercase block mb-1 font-bold">
                          After Photo Evidence
                        </span>
                        <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-emerald-400 shadow-md ring-2 ring-emerald-400/30 bg-slate-100">
                          {order.afterPhoto ? (
                            <img src={order.afterPhoto} alt="After repair" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 p-2 text-center">
                              Not uploaded yet
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Approve / Rework Buttons */}
                    <div className="flex flex-col justify-center gap-2 shrink-0">
                      {order.status === 'Pending Verification' ? (
                        <>
                          <button
                            onClick={() => handleApproveWork(order.id)}
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Approve &amp; Mark Completed
                          </button>
                          <button
                            onClick={() => {
                              setReworkModalOrder(order);
                              setReworkFeedback('');
                            }}
                            className="px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                          >
                            <AlertTriangle className="w-4 h-4" />
                            Request Rework
                          </button>
                        </>
                      ) : order.status === 'Completed' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-xl">
                          <Check className="w-4 h-4" />
                          Approved &bull; Completed
                        </span>
                      ) : order.status === 'Rework Requested' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-100 px-3 py-1.5 rounded-xl">
                          <Clock className="w-4 h-4" />
                          Rework Dispatched
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500 font-medium">{order.status}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 4: PATROL SCHEDULING & DISPATCH ─── */}
      {activeTab === 'patrols' && (
        <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Government Inspection Patrol Schedules</h2>
              <p className="text-xs text-slate-500">
                Track field verification patrols dispatched from Citizen Reports or scheduled proactively by Admin
              </p>
            </div>
            <button
              onClick={() => setNewPatrolModal(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule New Patrol
            </button>
          </div>

          {patrolTasks.length === 0 ? (
            <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-200 space-y-2">
              <ClipboardCheck className="w-9 h-9 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">No Patrol Tasks Scheduled Yet</div>
              <p className="text-xs text-slate-500">
                Assign a Citizen Report to an Inspector or click &ldquo;Schedule New Patrol&rdquo; above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3.5 rounded-l-xl">Patrol ID</th>
                    <th className="p-3.5">Target / Origin</th>
                    <th className="p-3.5">Assigned Inspector</th>
                    <th className="p-3.5">Scheduled</th>
                    <th className="p-3.5">Priority</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 rounded-r-xl">Verification / Instructions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patrolTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-slate-900">{task.id}</td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{task.wellName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {task.wellId} {task.linkedReportId ? `• Report ${task.linkedReportId}` : ''}
                        </div>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-800">{task.assignedInspector}</td>
                      <td className="p-3.5 font-mono text-slate-600">{task.scheduledDate}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            task.priority === 'Critical' || task.priority === 'High'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {task.status === 'Completed' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" />
                            {task.status}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-slate-600 max-w-xs truncate">
                        {task.verificationResult ? `Verified: ${task.verificationResult.condition}` : task.instructions}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 5: USER & ROLE MANAGEMENT ─── */}
      {activeTab === 'users' && (
        <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">User &amp; Role Access Control</h2>
              <p className="text-xs text-slate-500">
                Manage accounts, role assignments, and organizational scopes across the 4 role tiers
              </p>
            </div>
            <button
              onClick={() => setNewUserModal(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Create Personnel Account
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {users.map((u) => {
              const roleMeta = ROLE_LABELS[u.role] || { label: u.role, title: u.role };
              return (
                <div
                  key={u.id}
                  className="p-5 rounded-3xl bg-slate-50/80 hover:bg-slate-50 border border-slate-200/90 shadow-xs space-y-3 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={u.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.email}`}
                      alt={u.name}
                      className="w-12 h-12 rounded-2xl bg-white border border-slate-200 p-1 shrink-0 object-cover"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-slate-900 truncate">{u.name}</h3>
                      <p className="text-[11px] text-slate-500 font-mono truncate">{u.email}</p>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Security Role</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          u.role === USER_ROLES.ADMIN
                            ? 'bg-purple-100 text-purple-800 border border-purple-200'
                            : u.role === USER_ROLES.INSPECTOR
                            ? 'bg-teal-100 text-teal-800 border border-teal-200'
                            : u.role === USER_ROLES.TECHNICIAN
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-sky-100 text-sky-800 border border-sky-200'
                        }`}
                      >
                        {roleMeta.label || roleMeta.title}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-600 text-[11px] pt-1">
                      <span>Jurisdiction:</span>
                      <span className="font-semibold text-slate-800">
                        {u.district || u.assignedDistricts?.join(', ') || 'DKI Jakarta'}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-600 text-[11px]">
                      <span>Role Title:</span>
                      <span className="font-semibold text-slate-800 truncate max-w-[140px] text-right">{u.title || 'Staff'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── MODAL: CITIZEN REPORT FULL DETAIL & AI PRE-SCREEN ─── */}
      {reviewReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 font-bold">
                  Citizen Report Details
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {reviewReportModal.id} &bull; {reviewReportModal.issueType}
                </h3>
              </div>
              <button
                onClick={() => setReviewReportModal(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            {reviewReportModal.photoUrl && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 h-56 bg-slate-950">
                <img src={reviewReportModal.photoUrl} alt="Citizen evidence" className="w-full h-full object-cover" />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div><strong>Citizen:</strong> {reviewReportModal.reporterName || reviewReportModal.userName}</div>
              <div><strong>Status:</strong> {reviewReportModal.status}</div>
              <div><strong>Location:</strong> {reviewReportModal.address}, {reviewReportModal.district}</div>
              <div><strong>Submitted:</strong> {reviewReportModal.timestamp || reviewReportModal.submittedAt}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <strong className="block mb-1 text-slate-700">Citizen Description:</strong>
              <p className="text-slate-800 leading-relaxed">{reviewReportModal.description}</p>
            </div>

            {reviewReportModal.adminAiAnalysis && (
              <div className="p-4 rounded-2xl bg-cyan-50 border border-cyan-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <strong className="text-cyan-900">AI Vision Analysis Result (Advisory Only)</strong>
                  <span className="font-mono font-bold text-cyan-900">{reviewReportModal.adminAiAnalysis.confidence}</span>
                </div>
                <div className="font-bold text-slate-900">
                  {reviewReportModal.adminAiAnalysis.detectedIssue} ({reviewReportModal.adminAiAnalysis.classification})
                </div>
                <p className="text-cyan-950">{reviewReportModal.adminAiAnalysis.recommendation}</p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              {reviewReportModal.photoUrl &&
                (reviewReportModal.status === 'Pending Admin Review' || reviewReportModal.status === 'Unverified') && (
                  <button
                    type="button"
                    onClick={() => handleAnalyzeCitizenReportPhoto(reviewReportModal)}
                    disabled={analyzingReportId === reviewReportModal.id}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {analyzingReportId === reviewReportModal.id ? 'Analyzing...' : 'Analyze Image (AI)'}
                  </button>
                )}
              <button
                type="button"
                onClick={() => setReviewReportModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: ASSIGN CITIZEN REPORT TO INSPECTOR ─── */}
      {assignInspectorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-teal-700 font-bold">
                  Stage 2 &rarr; Stage 3: Dispatch Field Inspector
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Assign Report {assignInspectorModal.id} to Inspector
                </h3>
              </div>
              <button
                onClick={() => setAssignInspectorModal(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div><strong>Citizen:</strong> {assignInspectorModal.reporterName || assignInspectorModal.userName} ({assignInspectorModal.district})</div>
              <div><strong>Issue:</strong> {assignInspectorModal.issueType}</div>
              <div><strong>Location:</strong> {assignInspectorModal.address}</div>
            </div>

            <form onSubmit={handleSubmitAssignInspector} className="space-y-4 text-xs text-slate-700">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Assign Field Inspector</label>
                <select
                  value={selectedInspectorId}
                  onChange={(e) => setSelectedInspectorId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                >
                  {inspectors.map((ins) => (
                    <option key={ins.id} value={ins.id}>
                      {ins.name} ({ins.assignedDistricts?.join(', ') || ins.district || 'DKI Jakarta'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 font-semibold text-slate-700">Inspection Priority</label>
                <select
                  value={inspectorPriority}
                  onChange={(e) => setInspectorPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                >
                  <option value="High">High Priority (24 Hours)</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-semibold text-slate-700">Instructions for Field Inspector</label>
                <textarea
                  rows={3}
                  value={inspectorDispatchNotes}
                  onChange={(e) => setInspectorDispatchNotes(e.target.value)}
                  placeholder="Enter instructions for field verification and photo documentation..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignInspectorModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold shadow-md"
                >
                  Dispatch to Inspector
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: ASSIGN TECHNICIAN (FROM VERIFIED REPORT OR AI ANALYSIS) ─── */}
      {assignTechTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold">
                  Technician Dispatch Order
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Assign Repair Task ({assignTechTarget.item.id})
                </h3>
              </div>
              <button
                onClick={() => setAssignTechTarget(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitAssignTechnician} className="space-y-4 text-xs text-slate-700">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Select Technician</label>
                <select
                  value={selectedTechnicianId}
                  onChange={(e) => setSelectedTechnicianId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name} ({tech.teamName || tech.department || 'URC Maintenance'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Priority Level</label>
                  <select
                    value={techPriority}
                    onChange={(e) => setTechPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  >
                    <option value="Critical">Critical (Immediate)</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Target Completion</label>
                  <input
                    type="date"
                    value={techTargetDate}
                    onChange={(e) => setTechTargetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-semibold text-slate-700">Repair Instructions</label>
                <textarea
                  rows={3}
                  value={techInstructions}
                  onChange={(e) => setTechInstructions(e.target.value)}
                  placeholder="Describe required desilting, jetting, or cover replacement actions..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignTechTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-md"
                >
                  Confirm &amp; Dispatch Technician
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: REQUEST REWORK FROM TECHNICIAN ─── */}
      {reworkModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-rose-700 font-bold">
                  Quality Control Rejection
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Request Rework: {reworkModalOrder.id}
                </h3>
              </div>
              <button
                onClick={() => setReworkModalOrder(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitRework} className="space-y-4 text-xs text-slate-700">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Rework Instructions</label>
                <textarea
                  rows={3}
                  value={reworkFeedback}
                  onChange={(e) => setReworkFeedback(e.target.value)}
                  placeholder="Enter instructions for technician follow-up..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReworkModalOrder(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-md"
                >
                  Send Rework Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: SCHEDULE NEW PATROL ─── */}
      {newPatrolModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-700 font-bold">
                  Field Schedule
                </span>
                <h3 className="text-base font-bold text-slate-900">Schedule Inspection Patrol</h3>
              </div>
              <button
                onClick={() => setNewPatrolModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreatePatrol} className="space-y-4 text-xs text-slate-700">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Target Infiltration Well</label>
                <select
                  value={patrolWellId}
                  onChange={(e) => setPatrolWellId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                >
                  {wells.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.id} &bull; {w.name} ({w.district}) &bull; Priority: {w.priorityLevel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Assigned Inspector</label>
                  <select
                    value={patrolInspectorId}
                    onChange={(e) => setPatrolInspectorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  >
                    {inspectors.map((ins) => (
                      <option key={ins.id} value={ins.id}>{ins.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Patrol Priority</label>
                  <select
                    value={patrolPriority}
                    onChange={(e) => setPatrolPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  >
                    <option value="Critical">Critical (Immediate Audit)</option>
                    <option value="High">High (Within 24 Hours)</option>
                    <option value="Medium">Medium (Routine Patrol)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-semibold text-slate-700">Field Instructions &amp; Objectives</label>
                <textarea
                  rows={2}
                  value={patrolInstructions}
                  onChange={(e) => setPatrolInstructions(e.target.value)}
                  placeholder="Audit inlet sediment depth and upload evidence photograph..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewPatrolModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold shadow-md"
                >
                  Dispatch Patrol Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE INTERNAL USER ─── */}
      {newUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-700 font-bold">
                  Security Access Control
                </span>
                <h3 className="text-base font-bold text-slate-900">Add System User Account</h3>
              </div>
              <button
                onClick={() => setNewUserModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs text-slate-700">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  value={newUserData.name}
                  onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                  placeholder="e.g. Hendra Wijaya"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    value={newUserData.email}
                    onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                    placeholder="hendra@jakarta.go.id"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Temporary Password</label>
                  <input
                    type="text"
                    value={newUserData.password}
                    onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Role Tier</label>
                  <select
                    value={newUserData.role}
                    onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  >
                    <option value={USER_ROLES.INSPECTOR}>Government Inspector</option>
                    <option value={USER_ROLES.TECHNICIAN}>Technician (Maintenance)</option>
                    <option value={USER_ROLES.ADMIN}>Government Administrator</option>
                    <option value={USER_ROLES.COMMUNITY}>Community Citizen</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Jurisdiction District</label>
                  <select
                    value={newUserData.district}
                    onChange={(e) => setNewUserData({ ...newUserData, district: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                  >
                    <option value="Jakarta Pusat">Jakarta Pusat</option>
                    <option value="Jakarta Selatan">Jakarta Selatan</option>
                    <option value="Jakarta Barat">Jakarta Barat</option>
                    <option value="Jakarta Timur">Jakarta Timur</option>
                    <option value="Jakarta Utara">Jakarta Utara</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-semibold text-slate-700">Job Title</label>
                <input
                  type="text"
                  value={newUserData.title}
                  onChange={(e) => setNewUserData({ ...newUserData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewUserModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedWellRecord && (
        <InspectionDetailModal record={selectedWellRecord} onClose={() => setSelectedWellRecord(null)} />
      )}
    </div>
  );
}
