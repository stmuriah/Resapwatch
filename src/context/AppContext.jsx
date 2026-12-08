import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  DEMO_WELLS,
  DEMO_FLOOD_RISK_ZONES
} from '../data/demoData';

const AppContext = createContext();

const getApiBase = () =>
  typeof window !== 'undefined' && window.location.pathname.startsWith('/resapwatch')
    ? '/resapwatch/api'
    : '/api';

const DATA_VERSION = 'v6_real_workflow_no_demo_photos';

const DEMO_SEED_IDS = new Set([
  'CR-2026-001', 'CR-2026-002', 'CR-2026-003',
  'PTR-2026-01', 'PTR-2026-02', 'PTR-2026-03',
  'INS-2026-1101', 'INS-2026-1102', 'INS-2026-1103', 'INS-2026-1104',
  'INS-2026-1105', 'INS-2026-1106', 'INS-2026-1107', 'INS-2026-1108',
  'MNT-2026-081', 'MNT-2026-082', 'MNT-2026-083', 'MNT-2026-084'
]);

const isDemoPhotoPath = (url) => typeof url === 'string' && url.includes('/wells/');

const filterPreservedRecords = (items) => {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => {
    if (!item || DEMO_SEED_IDS.has(item.id)) return false;
    if (isDemoPhotoPath(item.photoUrl) || isDemoPhotoPath(item.beforePhoto) || isDemoPhotoPath(item.afterPhoto)) {
      return false;
    }
    return true;
  });
};

const loadStoredList = (key, fallback = []) => {
  try {
    const version = localStorage.getItem('resapwatch_data_version');
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (version === DATA_VERSION) {
      return Array.isArray(parsed) ? parsed : fallback;
    }
    // Preserve any real user-created records during migration while stripping seeded demo photos
    const preserved = filterPreservedRecords(parsed);
    return preserved.length > 0 ? preserved : fallback;
  } catch (e) {
    console.error(`Error loading ${key}:`, e);
    return fallback;
  }
};

export function AppProvider({ children }) {
  // Infiltration Wells (GIS Infrastructure Nodes)
  const [wells, setWells] = useState(() => {
    try {
      const version = localStorage.getItem('resapwatch_data_version');
      if (version === DATA_VERSION) {
        const saved = localStorage.getItem('resapwatch_wells');
        if (saved) return JSON.parse(saved);
      } else {
        const saved = localStorage.getItem('resapwatch_wells');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((w) => ({
              ...w,
              photoUrl: isDemoPhotoPath(w.photoUrl) ? null : w.photoUrl
            }));
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
    return DEMO_WELLS;
  });

  // Official Inspections Registry (starts empty; populated only by real inspections/analyses)
  const [inspections, setInspections] = useState(() => loadStoredList('resapwatch_inspections', []));

  // Saved AI Vision Analyses (from Admin & Inspector, linked to reports/patrols/maintenance)
  const [aiAnalyses, setAiAnalyses] = useState(() => loadStoredList('resapwatch_ai_analyses', []));

  // Maintenance Work Orders
  const [maintenance, setMaintenance] = useState(() => loadStoredList('resapwatch_maintenance', []));

  // Citizen / Community Reports
  const [communityReports, setCommunityReports] = useState(() => loadStoredList('resapwatch_community_reports', []));

  // Field Inspector Patrol & Verification Tasks
  const [patrolTasks, setPatrolTasks] = useState(() => loadStoredList('resapwatch_patrol_tasks', []));

  const [floodRiskZones, setFloodRiskZones] = useState(DEMO_FLOOD_RISK_ZONES);
  const dbHydratedRef = useRef(false);
  const skipNextSyncRef = useRef(false);

  // Hydrate all operational state from local MySQL database via PHP API
  useEffect(() => {
    let active = true;
    const loadFromDb = async () => {
      try {
        const res = await fetch(`${getApiBase()}/data.php`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data.success) return;

        skipNextSyncRef.current = true;
        if (Array.isArray(data.wells) && data.wells.length > 0) setWells(data.wells);
        if (Array.isArray(data.floodRiskZones) && data.floodRiskZones.length > 0) setFloodRiskZones(data.floodRiskZones);
        if (Array.isArray(data.inspections)) setInspections(data.inspections);
        if (Array.isArray(data.aiAnalyses)) setAiAnalyses(data.aiAnalyses);
        if (Array.isArray(data.maintenance)) setMaintenance(data.maintenance);
        if (Array.isArray(data.communityReports)) setCommunityReports(data.communityReports);
        if (Array.isArray(data.patrolTasks)) setPatrolTasks(data.patrolTasks);
      } catch (e) {
        // Fallback to localStorage state if API server is offline
      } finally {
        if (active) {
          dbHydratedRef.current = true;
        }
      }
    };
    loadFromDb();
    return () => {
      active = false;
    };
  }, []);

  // Sync operational mutations to MySQL database via PHP API
  useEffect(() => {
    if (!dbHydratedRef.current) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      fetch(`${getApiBase()}/data.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync',
          wells,
          inspections,
          aiAnalyses,
          communityReports,
          patrolTasks,
          maintenance
        })
      }).catch(() => {});
    }, 120);

    return () => clearTimeout(timer);
  }, [wells, inspections, aiAnalyses, communityReports, patrolTasks, maintenance]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('resapwatch_data_version', DATA_VERSION);
      localStorage.setItem('resapwatch_wells', JSON.stringify(wells));
    } catch (e) {
      console.error('Storage quota error saving wells:', e);
    }
  }, [wells]);

  useEffect(() => {
    try {
      localStorage.setItem('resapwatch_inspections', JSON.stringify(inspections));
    } catch (e) {
      console.error('Storage quota error saving inspections:', e);
    }
  }, [inspections]);

  useEffect(() => {
    try {
      localStorage.setItem('resapwatch_ai_analyses', JSON.stringify(aiAnalyses));
    } catch (e) {
      console.error('Storage quota error saving aiAnalyses:', e);
    }
  }, [aiAnalyses]);

  useEffect(() => {
    try {
      localStorage.setItem('resapwatch_maintenance', JSON.stringify(maintenance));
    } catch (e) {
      console.error('Storage quota error saving maintenance:', e);
    }
  }, [maintenance]);

  useEffect(() => {
    try {
      localStorage.setItem('resapwatch_community_reports', JSON.stringify(communityReports));
    } catch (e) {
      console.error('Storage quota error saving communityReports:', e);
    }
  }, [communityReports]);

  useEffect(() => {
    try {
      localStorage.setItem('resapwatch_patrol_tasks', JSON.stringify(patrolTasks));
    } catch (e) {
      console.error('Storage quota error saving patrolTasks:', e);
    }
  }, [patrolTasks]);

  const calculatePriority = (condition, floodVulnerability) => {
    if (condition === 'Unclear') return 'Provisional';
    if (condition === 'Visible Blockage' || condition === 'Severe Sediment' || condition === 'Structural Damage') {
      return floodVulnerability === 'High' ? 'High' : 'Medium';
    }
    return floodVulnerability === 'High' ? 'Medium' : 'Low';
  };

  const nowFormatted = () => new Date().toISOString().replace('T', ' ').slice(0, 16);
  const todayFormatted = () => new Date().toISOString().split('T')[0];

  // ─────────────────────────────────────────────────────────────
  // 1. OFFICIAL INSPECTION & AI VISION WORKFLOW
  // ─────────────────────────────────────────────────────────────
  const addInspection = (newInspection) => {
    const normalizedResult =
      newInspection.result ||
      (newInspection.condition === 'Clean & Clear'
        ? 'No Visible Blockage'
        : newInspection.condition === 'Moderate Sediment'
        ? 'Unclear'
        : newInspection.condition || 'Visible Blockage');

    const record = {
      id: newInspection.id || `INS-${Date.now().toString().slice(-6)}`,
      date: newInspection.date || todayFormatted(),
      confidence: newInspection.confidence || 'Manual Field Audit',
      status:
        newInspection.status ||
        (normalizedResult === 'Visible Blockage'
          ? 'Requires Maintenance'
          : normalizedResult === 'Unclear'
          ? 'Re-inspection Needed'
          : 'Normal'),
      verificationNote: newInspection.verificationNote || 'Verified optical surface condition.',
      ...newInspection,
      result: normalizedResult
    };

    setInspections((prev) => [record, ...prev]);

    if (record.wellId) {
      setWells((prev) =>
        prev.map((well) => {
          if (well.id === record.wellId) {
            const updatedPriority = calculatePriority(normalizedResult, well.floodVulnerability);
            return {
              ...well,
              currentCondition: normalizedResult,
              priorityLevel: updatedPriority,
              lastInspected: record.date,
              inspectorName: record.inspector || well.inspectorName,
              photoUrl: record.photoUrl || well.photoUrl,
              notes: record.notes || well.notes
            };
          }
          return well;
        })
      );
    }

    return record;
  };

  /**
   * Save AI Vision Analysis from either Inspector or Admin.
   * - Inspector submissions automatically enter Admin Dashboard with status 'Pending Admin Review'.
   * - Admin standalone analyses are saved with status 'Saved by Admin' and can be dispatched to Technician.
   */
  const submitAiAnalysis = ({
    sourceRole,
    submittedById,
    submittedByName,
    wellId = '',
    wellName = '',
    district = 'Jakarta Barat',
    locationLabel = '',
    photoUrl,
    detectedIssue,
    classification,
    severity = 'Medium',
    confidence,
    confidenceScore,
    features = [],
    recommendation = '',
    notes = '',
    linkedReportId = null,
    linkedPatrolId = null
  }) => {
    const matchedWell = wellId ? wells.find((w) => w.id === wellId) : null;
    const analysisId = `AI-${Date.now().toString().slice(-6)}`;
    const timestamp = nowFormatted();

    const record = {
      id: analysisId,
      sourceRole,
      submittedById: submittedById || null,
      submittedByName: submittedByName || (sourceRole === 'inspector' ? 'Field Inspector' : 'Administrator'),
      wellId: matchedWell?.id || wellId || null,
      wellName: matchedWell?.name || wellName || locationLabel || 'Standalone Field Upload',
      district: matchedWell?.district || district,
      locationLabel: locationLabel || matchedWell?.address || '',
      photoUrl,
      detectedIssue,
      classification,
      severity,
      confidence,
      confidenceScore,
      features,
      recommendation,
      notes,
      linkedReportId,
      linkedPatrolId,
      linkedMaintenanceId: null,
      status: sourceRole === 'inspector' ? 'Pending Admin Review' : 'Saved by Admin',
      createdAt: timestamp,
      reviewedAt: null,
      reviewedBy: null,
      adminDecisionNotes: ''
    };

    setAiAnalyses((prev) => [record, ...prev]);

    // Also add into official inspections registry when associated with a well or field photo
    addInspection({
      id: `INS-${Date.now().toString().slice(-6)}`,
      wellId: matchedWell?.id || 'CUSTOM-LOC',
      wellName: record.wellName,
      district: record.district,
      date: todayFormatted(),
      inspector: record.submittedByName,
      result: classification,
      confidence,
      blockageTypes: features,
      notes: notes || `${detectedIssue}. ${recommendation}`,
      photoUrl,
      aiAnalysisId: analysisId,
      sourceRole
    });

    return record;
  };

  /**
   * Admin dispatches a Technician repair task based on a saved AI Vision Analysis (from Inspector or Admin).
   */
  const adminAssignTechnicianFromAi = (
    analysisId,
    { technicianId, technicianName, assignedTeam, priority, targetCompletion, instructions, adminName }
  ) => {
    const targetAnalysis = aiAnalyses.find((a) => a.id === analysisId);
    if (!targetAnalysis) return null;

    const nowStr = nowFormatted();
    const mntId = `MNT-${Date.now().toString().slice(-6)}`;
    const linkedWell = targetAnalysis.wellId ? wells.find((w) => w.id === targetAnalysis.wellId) : null;

    const newOrder = {
      id: mntId,
      wellId: targetAnalysis.wellId || 'CUSTOM-LOC',
      wellName: targetAnalysis.wellName || 'Reported Well Location',
      district: targetAnalysis.district || linkedWell?.district || 'Jakarta Barat',
      location: targetAnalysis.locationLabel || linkedWell?.address || targetAnalysis.wellName,
      reportDate: todayFormatted(),
      targetCompletion: targetCompletion || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      completionDate: null,
      status: 'Pending',
      priority: priority || (targetAnalysis.severity === 'High' ? 'High' : 'Medium'),
      assignedTeam: assignedTeam || 'Unit Reaksi Cepat (URC) SDA',
      assignedTechnicianId: technicianId || 'USR-TEC-01',
      leadTechnician: technicianName || 'Rahmat Hidayat',
      actionType: 'AI-Diagnosed Remedial Desilting & Repair',
      issueDescription: targetAnalysis.detectedIssue || targetAnalysis.classification,
      beforePhoto: targetAnalysis.photoUrl,
      afterPhoto: null,
      progressPercent: 0,
      sourceType: targetAnalysis.sourceRole === 'inspector' ? 'inspector_ai' : 'admin_ai',
      linkedAiAnalysisId: targetAnalysis.id,
      linkedReportId: targetAnalysis.linkedReportId || null,
      linkedPatrolId: targetAnalysis.linkedPatrolId || null,
      aiSummary: `${targetAnalysis.classification} (${targetAnalysis.confidence}) — ${targetAnalysis.detectedIssue}`,
      activityLog: [
        {
          time: nowStr,
          text: `Admin (${adminName || 'Administrator'}) assigned repair task to ${technicianName} from AI Analysis (${targetAnalysis.id}).`
        }
      ],
      notes: instructions || targetAnalysis.recommendation || 'Execute clearing & verification based on AI diagnosis.'
    };

    setMaintenance((prev) => [newOrder, ...prev]);

    setAiAnalyses((prev) =>
      prev.map((a) =>
        a.id === analysisId
          ? {
              ...a,
              status: 'Dispatched to Technician',
              linkedMaintenanceId: mntId,
              reviewedAt: nowStr,
              reviewedBy: adminName || 'Bambang Suryono, S.T.',
              adminDecisionNotes: instructions || `Assigned to technician ${technicianName}.`
            }
          : a
      )
    );

    if (targetAnalysis.linkedReportId) {
      setCommunityReports((prev) =>
        prev.map((rep) =>
          rep.id === targetAnalysis.linkedReportId
            ? {
                ...rep,
                status: 'Assigned to Technician',
                linkedMaintenanceId: mntId,
                assignedTechnician: technicianName,
                assignedTechnicianId: technicianId
              }
            : rep
        )
      );
    }

    return newOrder;
  };

  const adminMarkAiReviewed = (analysisId, decisionNotes = '', adminName = 'Bambang Suryono, S.T.') => {
    const nowStr = nowFormatted();
    setAiAnalyses((prev) =>
      prev.map((a) =>
        a.id === analysisId
          ? {
              ...a,
              status: 'Reviewed - No Action Needed',
              reviewedAt: nowStr,
              reviewedBy: adminName,
              adminDecisionNotes: decisionNotes || 'Reviewed by Administrator; no urgent field dispatch required.'
            }
          : a
      )
    );
  };

  // ─────────────────────────────────────────────────────────────
  // 2. STRICT CITIZEN -> ADMIN -> INSPECTOR -> ADMIN -> TECHNICIAN WORKFLOW
  // ─────────────────────────────────────────────────────────────
  const addCommunityReport = (reportData) => {
    const timestamp = nowFormatted();
    const matchedWell = reportData.wellId ? wells.find((w) => w.id === reportData.wellId) : null;

    const newReport = {
      id: `CR-${Date.now().toString().slice(-6)}`,
      status: 'Pending Admin Review',
      submittedAt: timestamp,
      timestamp,
      verifiedAt: null,
      verifiedBy: null,
      adminNotes: '',
      adminAiAnalysis: null,
      inspectorVerification: null,
      linkedPatrolId: null,
      linkedMaintenanceId: null,
      wellName: matchedWell?.name || reportData.wellName || reportData.address,
      ...reportData
    };

    setCommunityReports((prev) => [newReport, ...prev]);
    return newReport;
  };

  /**
   * Admin runs AI Vision Analysis on a Citizen Report photo.
   * Saves the AI result on the report and in aiAnalyses, keeping final decision with Admin.
   */
  const saveReportAiAnalysis = (reportId, aiResult, adminUser) => {
    const targetReport = communityReports.find((r) => r.id === reportId);
    if (!targetReport) return null;

    const savedAi = submitAiAnalysis({
      sourceRole: 'admin',
      submittedById: adminUser?.id || 'USR-ADM-01',
      submittedByName: adminUser?.name || 'Administrator',
      wellId: targetReport.wellId || '',
      wellName: targetReport.wellName || targetReport.address,
      district: targetReport.district,
      locationLabel: `${targetReport.address}, ${targetReport.subdistrict}`,
      photoUrl: targetReport.photoUrl,
      detectedIssue: aiResult.detectedIssue,
      classification: aiResult.classification,
      severity: aiResult.severity,
      confidence: aiResult.confidence,
      confidenceScore: aiResult.confidenceScore,
      features: aiResult.features,
      recommendation: aiResult.recommendation,
      notes: `AI pre-screening on Citizen Report ${reportId}`,
      linkedReportId: reportId
    });

    const analyzedAt = nowFormatted();
    setCommunityReports((prev) =>
      prev.map((rep) =>
        rep.id === reportId
          ? {
              ...rep,
              adminAiAnalysis: {
                ...aiResult,
                analysisId: savedAi.id,
                analyzedAt,
                analyzedBy: adminUser?.name || 'Administrator'
              }
            }
          : rep
      )
    );

    return savedAi;
  };

  /**
   * Stage B -> C: Admin assigns a Citizen Report to an Inspector for field verification.
   * NEVER bypasses Inspector to Technician.
   */
  const adminAssignReportToInspector = (
    reportId,
    { inspectorId, inspectorName, priority, adminNotes, scheduledDate, adminName }
  ) => {
    const targetReport = communityReports.find((r) => r.id === reportId);
    if (!targetReport) return null;

    const nowStr = nowFormatted();
    const patrolId = `PTR-${Date.now().toString().slice(-6)}`;
    const wellTarget = targetReport.wellId ? wells.find((w) => w.id === targetReport.wellId) : null;

    const newPatrol = {
      id: patrolId,
      linkedReportId: reportId,
      inspectorId: inspectorId || 'USR-INS-01',
      inspectorName: inspectorName || 'Siti Rahmawati',
      assignedInspector: inspectorName || 'Siti Rahmawati',
      title: `Field Verification for Citizen Report ${reportId}`,
      district: targetReport.district || wellTarget?.district || 'Jakarta Barat',
      location: `${targetReport.address}${targetReport.subdistrict ? `, ${targetReport.subdistrict}` : ''}`,
      scheduledDate: scheduledDate || todayFormatted(),
      status: 'Assigned',
      priority: priority || targetReport.urgency || 'High',
      wellId: targetReport.wellId || wellTarget?.id || 'CUSTOM-LOC',
      wellName: targetReport.wellName || wellTarget?.name || targetReport.address,
      targetCoordinates: wellTarget?.coordinates || [-6.1754, 106.8272],
      coordinates: targetReport.coordinates || '-6.1754, 106.8272',
      citizenReporterName: targetReport.reporterName,
      citizenIssueType: targetReport.issueType,
      citizenDescription: targetReport.description,
      citizenPhotoUrl: targetReport.photoUrl,
      adminAiAnalysis: targetReport.adminAiAnalysis || null,
      adminNotes: adminNotes || 'Verify citizen report condition on site and report back to Admin.',
      instructions: adminNotes || `Inspect citizen report (${targetReport.issueType}): ${targetReport.description}`,
      completedChecklist: null,
      verificationResult: null
    };

    setPatrolTasks((prev) => [newPatrol, ...prev]);

    setCommunityReports((prev) =>
      prev.map((rep) =>
        rep.id === reportId
          ? {
              ...rep,
              status: 'Assigned to Inspector',
              linkedPatrolId: patrolId,
              assignedInspectorId: inspectorId || 'USR-INS-01',
              assignedInspector: inspectorName || 'Siti Rahmawati',
              verifiedAt: nowStr,
              verifiedBy: adminName || 'Bambang Suryono, S.T. (Admin)',
              adminNotes:
                adminNotes ||
                `Assigned to Inspector ${inspectorName || 'Siti Rahmawati'} for field verification (${patrolId}).`
            }
          : rep
      )
    );

    return newPatrol;
  };

  /**
   * Stage C -> D: Inspector submits field verification results back to Admin.
   */
  const submitInspectorVerification = (
    taskId,
    {
      inspectorId,
      inspectorName,
      isIssueConfirmed,
      condition,
      verificationNotes,
      verificationPhotoUrl,
      checklist,
      aiAnalysisResult
    }
  ) => {
    const task = patrolTasks.find((t) => t.id === taskId);
    if (!task) return null;

    const nowStr = nowFormatted();
    const finalPhoto = verificationPhotoUrl || task.citizenPhotoUrl || null;

    const verificationPayload = {
      isIssueConfirmed,
      condition,
      notes: verificationNotes,
      photoUrl: finalPhoto,
      checklist,
      aiAnalysisResult: aiAnalysisResult || null,
      inspectorId,
      inspectorName,
      submittedAt: nowStr
    };

    setPatrolTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'Completed',
              completedDate: nowStr,
              completedChecklist: checklist,
              verificationResult: verificationPayload
            }
          : t
      )
    );

    const insRecord = addInspection({
      wellId: task.wellId,
      wellName: task.wellName,
      district: task.district,
      condition,
      result: isIssueConfirmed
        ? condition === 'Moderate Sediment'
          ? 'Unclear'
          : 'Visible Blockage'
        : 'No Visible Blockage',
      confidence: aiAnalysisResult?.confidence || 'Field Verified',
      blockageTypes: aiAnalysisResult?.features || [condition],
      notes: `${verificationNotes} [Verified by ${inspectorName}]`,
      inspector: inspectorName,
      photoUrl: finalPhoto,
      linkedReportId: task.linkedReportId || null
    });

    if (task.linkedReportId) {
      setCommunityReports((prev) =>
        prev.map((rep) =>
          rep.id === task.linkedReportId
            ? {
                ...rep,
                status: 'Inspector Verified - Pending Admin Decision',
                inspectorVerification: {
                  ...verificationPayload,
                  inspectionId: insRecord.id
                }
              }
            : rep
        )
      );
    }

    return verificationPayload;
  };

  /**
   * Stage D -> E: Admin reviews Inspector verification and dispatches Technician.
   * Blocked if the Citizen Report has not yet been verified by an Inspector.
   */
  const adminAssignReportToTechnician = (
    reportId,
    { technicianId, technicianName, assignedTeam, priority, targetCompletion, instructions, adminName }
  ) => {
    const targetReport = communityReports.find((r) => r.id === reportId);
    if (!targetReport) return null;

    if (!targetReport.inspectorVerification && targetReport.status !== 'Inspector Verified - Pending Admin Decision') {
      console.warn('Cannot assign Citizen Report directly to Technician before Inspector verification.');
      return null;
    }

    const nowStr = nowFormatted();
    const mntId = `MNT-${Date.now().toString().slice(-6)}`;
    const beforeEvidence = targetReport.inspectorVerification?.photoUrl || targetReport.photoUrl || null;

    const newMnt = {
      id: mntId,
      wellId: targetReport.wellId || 'CUSTOM-LOC',
      wellName: targetReport.wellName || targetReport.address,
      district: targetReport.district || 'Jakarta Barat',
      location: `${targetReport.address}${targetReport.subdistrict ? `, ${targetReport.subdistrict}` : ''}`,
      reportDate: todayFormatted(),
      targetCompletion: targetCompletion || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      completionDate: null,
      status: 'Pending',
      priority: priority || targetReport.urgency || 'High',
      assignedTeam: assignedTeam || 'Unit Reaksi Cepat (URC) SDA',
      assignedTechnicianId: technicianId || 'USR-TEC-01',
      leadTechnician: technicianName || 'Rahmat Hidayat',
      actionType: 'Verified Citizen Hazard Repair & Desilting',
      issueDescription: `${targetReport.issueType} (Verified: ${targetReport.inspectorVerification?.condition || 'Confirmed'})`,
      beforePhoto: beforeEvidence,
      afterPhoto: null,
      progressPercent: 0,
      sourceType: 'citizen_verified',
      linkedReportId: reportId,
      linkedPatrolId: targetReport.linkedPatrolId || null,
      inspectorSummary: targetReport.inspectorVerification?.notes || '',
      aiSummary: targetReport.adminAiAnalysis
        ? `${targetReport.adminAiAnalysis.classification} (${targetReport.adminAiAnalysis.confidence})`
        : '',
      activityLog: [
        {
          time: nowStr,
          text: `Admin (${adminName || 'Administrator'}) dispatched repair order to ${technicianName} after Inspector verification (${targetReport.inspectorVerification?.inspectorName || 'Inspector'}).`
        }
      ],
      notes: instructions || targetReport.inspectorVerification?.notes || targetReport.description
    };

    setMaintenance((prev) => [newMnt, ...prev]);

    setCommunityReports((prev) =>
      prev.map((rep) =>
        rep.id === reportId
          ? {
              ...rep,
              status: 'Assigned to Technician',
              linkedMaintenanceId: mntId,
              assignedTechnicianId: technicianId || 'USR-TEC-01',
              assignedTechnician: technicianName || 'Rahmat Hidayat',
              adminNotes: instructions || `Verified by Inspector and assigned to Technician ${technicianName} (${mntId}).`
            }
          : rep
      )
    );

    return newMnt;
  };

  /**
   * Admin closes a Citizen Report after Inspector reports no problem or issue already resolved.
   */
  const adminCloseVerifiedReport = (reportId, notes = '', adminName = 'Bambang Suryono, S.T.') => {
    const nowStr = nowFormatted();
    setCommunityReports((prev) =>
      prev.map((rep) =>
        rep.id === reportId
          ? {
              ...rep,
              status: 'Completed',
              resolvedAt: nowStr,
              adminNotes: notes || `Closed by ${adminName} following Inspector verification (no repair dispatch required).`
            }
          : rep
      )
    );
  };

  const rejectCommunityReport = (reportId, rejectionReason) => {
    const nowStr = nowFormatted();
    setCommunityReports((prev) =>
      prev.map((rep) =>
        rep.id === reportId
          ? {
              ...rep,
              status: 'Rejected',
              verifiedAt: nowStr,
              verifiedBy: 'Bambang Suryono, S.T. (Admin)',
              adminNotes: rejectionReason || 'Rejected by Administrator during initial review.'
            }
          : rep
      )
    );
  };

  // ─────────────────────────────────────────────────────────────
  // 3. STANDALONE PATROL SCHEDULING
  // ─────────────────────────────────────────────────────────────
  const addPatrolTask = (taskData) => {
    const newTask = {
      id: `PTR-${Date.now().toString().slice(-6)}`,
      status: 'Assigned',
      completedChecklist: null,
      verificationResult: null,
      ...taskData
    };
    setPatrolTasks((prev) => [newTask, ...prev]);
    return newTask;
  };

  const completePatrolTask = (taskId, checklist = null) => {
    const nowStr = nowFormatted();
    setPatrolTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: 'Completed',
              completedDate: nowStr,
              completedChecklist: checklist
            }
          : task
      )
    );
  };

  // ─────────────────────────────────────────────────────────────
  // 4. TECHNICIAN & ADMIN MAINTENANCE WORKFLOW
  // ─────────────────────────────────────────────────────────────
  const updateMaintenanceStatus = (id, newStatus, noteText = '', updatedProgress = null, afterPhoto = null) => {
    const nowStr = nowFormatted();
    let linkedRepId = null;
    let linkedAiId = null;

    setMaintenance((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          linkedRepId = item.linkedReportId;
          linkedAiId = item.linkedAiAnalysisId;
          const newProgress = updatedProgress !== null ? updatedProgress : item.progressPercent;
          return {
            ...item,
            status: newStatus,
            progressPercent: newProgress,
            afterPhoto: afterPhoto || item.afterPhoto,
            resolutionNotes: noteText || item.resolutionNotes,
            activityLog: [
              ...(item.activityLog || []),
              {
                time: nowStr,
                text: noteText || `Technician updated status to ${newStatus} (${newProgress}%).`
              }
            ]
          };
        }
        return item;
      })
    );

    if (linkedRepId) {
      setCommunityReports((prev) =>
        prev.map((rep) =>
          rep.id === linkedRepId
            ? {
                ...rep,
                status:
                  newStatus === 'In Progress'
                    ? 'Under Repair'
                    : newStatus === 'Pending Verification'
                    ? 'Repair Submitted - Pending Admin Verification'
                    : rep.status
              }
            : rep
        )
      );
    }

    if (linkedAiId) {
      setAiAnalyses((prev) =>
        prev.map((a) =>
          a.id === linkedAiId
            ? {
                ...a,
                status: newStatus === 'In Progress' ? 'Under Maintenance' : a.status
              }
            : a
        )
      );
    }
  };

  const submitWorkForApproval = (id, { afterPhoto, notes, progressPercent = 100 }) => {
    const nowStr = nowFormatted();
    let linkedRepId = null;
    let linkedAiId = null;

    setMaintenance((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          linkedRepId = item.linkedReportId;
          linkedAiId = item.linkedAiAnalysisId;
          return {
            ...item,
            status: 'Pending Verification',
            progressPercent,
            afterPhoto: afterPhoto || item.afterPhoto || null,
            resolutionNotes: notes || item.resolutionNotes,
            activityLog: [
              ...(item.activityLog || []),
              {
                time: nowStr,
                text: `Technician submitted completed work for Admin verification: ${notes || 'Clearing and sediment desilting finished.'}`
              }
            ]
          };
        }
        return item;
      })
    );

    if (linkedRepId) {
      setCommunityReports((prev) =>
        prev.map((rep) =>
          rep.id === linkedRepId
            ? {
                ...rep,
                status: 'Repair Submitted - Pending Admin Verification',
                technicianAfterPhoto: afterPhoto || rep.technicianAfterPhoto,
                technicianNotes: notes
              }
            : rep
        )
      );
    }

    if (linkedAiId) {
      setAiAnalyses((prev) =>
        prev.map((a) => (a.id === linkedAiId ? { ...a, status: 'Pending Verification' } : a))
      );
    }
  };

  const adminApproveMaintenance = (id, approvalNotes = '') => {
    const nowStr = nowFormatted();
    const todayStr = todayFormatted();

    let targetWellId = null;
    let linkedRepId = null;
    let linkedAiId = null;
    let approvedAfterPhoto = null;

    setMaintenance((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          targetWellId = item.wellId;
          linkedRepId = item.linkedReportId;
          linkedAiId = item.linkedAiAnalysisId;
          approvedAfterPhoto = item.afterPhoto;
          return {
            ...item,
            status: 'Completed',
            progressPercent: 100,
            completionDate: todayStr,
            adminVerifiedBy: 'Bambang Suryono, S.T. (Admin)',
            adminVerifiedAt: nowStr,
            activityLog: [
              ...(item.activityLog || []),
              {
                time: nowStr,
                text: `Admin Verified & Approved: ${approvalNotes || 'Before and after photo evidence approved. Well restored.'}`
              }
            ]
          };
        }
        return item;
      })
    );

    if (targetWellId && targetWellId !== 'CUSTOM-LOC') {
      setWells((prev) =>
        prev.map((w) =>
          w.id === targetWellId
            ? {
                ...w,
                currentCondition: 'No Visible Blockage',
                priorityLevel: calculatePriority('No Visible Blockage', w.floodVulnerability),
                maintenanceStatus: 'Completed',
                photoUrl: approvedAfterPhoto || w.photoUrl
              }
            : w
        )
      );
    }

    if (linkedRepId) {
      setCommunityReports((prev) =>
        prev.map((rep) =>
          rep.id === linkedRepId
            ? {
                ...rep,
                status: 'Completed',
                resolvedAt: nowStr,
                adminNotes: approvalNotes || 'Maintenance completed and verified clean by Administrator.'
              }
            : rep
        )
      );
    } else if (targetWellId && targetWellId !== 'CUSTOM-LOC') {
      setCommunityReports((prev) =>
        prev.map((rep) =>
          rep.wellId === targetWellId && rep.status !== 'Completed' && rep.status !== 'Rejected'
            ? {
                ...rep,
                status: 'Completed',
                resolvedAt: nowStr,
                adminNotes: 'Maintenance completed and verified clean by Administrator.'
              }
            : rep
        )
      );
    }

    if (linkedAiId) {
      setAiAnalyses((prev) =>
        prev.map((a) => (a.id === linkedAiId ? { ...a, status: 'Completed' } : a))
      );
    }
  };

  const adminRequestRework = (id, reworkInstructions = '') => {
    const nowStr = nowFormatted();
    let linkedRepId = null;

    setMaintenance((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          linkedRepId = item.linkedReportId;
          return {
            ...item,
            status: 'Rework Requested',
            progressPercent: 65,
            activityLog: [
              ...(item.activityLog || []),
              {
                time: nowStr,
                text: `Admin Requested Rework: ${reworkInstructions || 'Please flush residual debris and upload an updated after photo.'}`
              }
            ]
          };
        }
        return item;
      })
    );

    if (linkedRepId) {
      setCommunityReports((prev) =>
        prev.map((rep) =>
          rep.id === linkedRepId
            ? {
                ...rep,
                status: 'Rework Requested',
                adminNotes: reworkInstructions || rep.adminNotes
              }
            : rep
        )
      );
    }
  };

  const assignMaintenanceTechnician = (id, { technicianId, leadTechnician, assignedTeam, priority, targetCompletion }) => {
    const nowStr = nowFormatted();
    setMaintenance((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            assignedTechnicianId: technicianId || item.assignedTechnicianId,
            leadTechnician: leadTechnician || item.leadTechnician,
            assignedTeam: assignedTeam || item.assignedTeam,
            priority: priority || item.priority,
            targetCompletion: targetCompletion || item.targetCompletion,
            activityLog: [
              ...(item.activityLog || []),
              {
                time: nowStr,
                text: `Admin assigned task to ${leadTechnician || item.leadTechnician} (${assignedTeam || item.assignedTeam}).`
              }
            ]
          };
        }
        return item;
      })
    );
  };

  // Clear local operational records (no demo photos restored)
  const resetDemoData = () => {
    setWells(DEMO_WELLS);
    setInspections([]);
    setAiAnalyses([]);
    setMaintenance([]);
    setCommunityReports([]);
    setPatrolTasks([]);
    localStorage.removeItem('resapwatch_wells');
    localStorage.removeItem('resapwatch_inspections');
    localStorage.removeItem('resapwatch_ai_analyses');
    localStorage.removeItem('resapwatch_maintenance');
    localStorage.removeItem('resapwatch_community_reports');
    localStorage.removeItem('resapwatch_patrol_tasks');
    fetch(`${getApiBase()}/data.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset' })
    }).catch(() => {});
  };

  return (
    <AppContext.Provider
      value={{
        wells,
        inspections,
        aiAnalyses,
        maintenance,
        floodRiskZones,
        communityReports,
        patrolTasks,
        addInspection,
        submitAiAnalysis,
        adminAssignTechnicianFromAi,
        adminMarkAiReviewed,
        addCommunityReport,
        saveReportAiAnalysis,
        adminAssignReportToInspector,
        submitInspectorVerification,
        adminAssignReportToTechnician,
        adminCloseVerifiedReport,
        rejectCommunityReport,
        addPatrolTask,
        completePatrolTask,
        updateMaintenanceStatus,
        submitWorkForApproval,
        adminApproveMaintenance,
        adminRequestRework,
        assignMaintenanceTechnician,
        resetDemoData,
        calculatePriority
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
