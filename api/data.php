<?php
require_once __DIR__ . '/config.php';

function mergeExtra(array $known, ?string $extraJson): array {
    $extra = decodeJsonField($extraJson, []);
    if (!is_array($extra)) $extra = [];
    return array_merge($extra, $known);
}

function buildExtra(array $item, array $knownKeys): ?string {
    $extra = array_diff_key($item, array_flip($knownKeys));
    return empty($extra) ? null : encodeJsonField($extra);
}

function mapWellRow(array $r): array {
    return [
        'id' => $r['id'],
        'name' => $r['name'],
        'code' => $r['code'],
        'district' => $r['district'],
        'subdistrict' => $r['subdistrict'],
        'address' => $r['address'],
        'coordinates' => [(float)$r['latitude'], (float)$r['longitude']],
        'depthMeters' => $r['depth_meters'] !== null ? (float)$r['depth_meters'] : null,
        'diameterCm' => $r['diameter_cm'] !== null ? (int)$r['diameter_cm'] : null,
        'installYear' => $r['install_year'] !== null ? (int)$r['install_year'] : null,
        'type' => $r['type'],
        'currentCondition' => $r['current_condition'],
        'priorityLevel' => $r['priority_level'],
        'floodVulnerability' => $r['flood_vulnerability'],
        'lastInspected' => $r['last_inspected'],
        'inspectorName' => $r['inspector_name'],
        'notes' => $r['notes'],
        'photoUrl' => $r['photo_url'],
        'maintenanceStatus' => $r['maintenance_status'],
    ];
}

function mapFloodZoneRow(array $r): array {
    return [
        'zoneName' => $r['zone_name'],
        'district' => $r['district'],
        'riskLevel' => $r['risk_level'],
        'vulnerabilityScore' => (int)$r['vulnerability_score'],
        'criticalFactors' => decodeJsonField($r['critical_factors'], []),
        'activeWellsCount' => (int)$r['active_wells_count'],
        'blockedWellsCount' => (int)$r['blocked_wells_count'],
        'lastMajorFlood' => $r['last_major_flood'],
        'recommendedAction' => $r['recommended_action'],
    ];
}

function mapInspectionRow(array $r): array {
    $known = [
        'id' => $r['id'],
        'wellId' => $r['well_id'],
        'wellName' => $r['well_name'],
        'district' => $r['district'],
        'date' => $r['date'],
        'inspector' => $r['inspector'],
        'result' => $r['result'],
        'condition' => $r['condition_label'],
        'confidence' => $r['confidence'],
        'status' => $r['status'],
        'verificationNote' => $r['verification_note'],
        'blockageTypes' => decodeJsonField($r['blockage_types'], []),
        'notes' => $r['notes'],
        'photoUrl' => $r['photo_url'],
        'aiAnalysisId' => $r['ai_analysis_id'],
        'sourceRole' => $r['source_role'],
        'linkedReportId' => $r['linked_report_id'],
    ];
    return mergeExtra($known, $r['extra_json'] ?? null);
}

function mapAiAnalysisRow(array $r): array {
    $known = [
        'id' => $r['id'],
        'sourceRole' => $r['source_role'],
        'submittedById' => $r['submitted_by_id'],
        'submittedByName' => $r['submitted_by_name'],
        'wellId' => $r['well_id'],
        'wellName' => $r['well_name'],
        'district' => $r['district'],
        'locationLabel' => $r['location_label'],
        'photoUrl' => $r['photo_url'],
        'detectedIssue' => $r['detected_issue'],
        'classification' => $r['classification'],
        'severity' => $r['severity'],
        'confidence' => $r['confidence'],
        'confidenceScore' => $r['confidence_score'] !== null ? (float)$r['confidence_score'] : null,
        'features' => decodeJsonField($r['features'], []),
        'recommendation' => $r['recommendation'],
        'notes' => $r['notes'],
        'linkedReportId' => $r['linked_report_id'],
        'linkedPatrolId' => $r['linked_patrol_id'],
        'linkedMaintenanceId' => $r['linked_maintenance_id'],
        'status' => $r['status'],
        'createdAt' => $r['created_at'],
        'reviewedAt' => $r['reviewed_at'],
        'reviewedBy' => $r['reviewed_by'],
        'adminDecisionNotes' => $r['admin_decision_notes'],
    ];
    return mergeExtra($known, $r['extra_json'] ?? null);
}

function mapCommunityReportRow(array $r): array {
    $known = [
        'id' => $r['id'],
        'reporterId' => $r['reporter_id'],
        'reporterName' => $r['reporter_name'],
        'reporterEmail' => $r['reporter_email'],
        'reporterPhone' => $r['reporter_phone'],
        'wellId' => $r['well_id'],
        'wellName' => $r['well_name'],
        'district' => $r['district'],
        'subdistrict' => $r['subdistrict'],
        'address' => $r['address'],
        'coordinates' => $r['coordinates'],
        'issueType' => $r['issue_type'],
        'urgency' => $r['urgency'],
        'description' => $r['description'],
        'photoUrl' => $r['photo_url'],
        'status' => $r['status'],
        'submittedAt' => $r['submitted_at'],
        'timestamp' => $r['timestamp'],
        'verifiedAt' => $r['verified_at'],
        'verifiedBy' => $r['verified_by'],
        'resolvedAt' => $r['resolved_at'],
        'adminNotes' => $r['admin_notes'],
        'adminAiAnalysis' => decodeJsonField($r['admin_ai_analysis'], null),
        'inspectorVerification' => decodeJsonField($r['inspector_verification'], null),
        'linkedPatrolId' => $r['linked_patrol_id'],
        'linkedMaintenanceId' => $r['linked_maintenance_id'],
        'assignedInspectorId' => $r['assigned_inspector_id'],
        'assignedInspector' => $r['assigned_inspector'],
        'assignedTechnicianId' => $r['assigned_technician_id'],
        'assignedTechnician' => $r['assigned_technician'],
        'technicianAfterPhoto' => $r['technician_after_photo'],
        'technicianNotes' => $r['technician_notes'],
    ];
    return mergeExtra($known, $r['extra_json'] ?? null);
}

function mapPatrolTaskRow(array $r): array {
    $known = [
        'id' => $r['id'],
        'linkedReportId' => $r['linked_report_id'],
        'inspectorId' => $r['inspector_id'],
        'inspectorName' => $r['inspector_name'],
        'assignedInspector' => $r['assigned_inspector'],
        'title' => $r['title'],
        'district' => $r['district'],
        'location' => $r['location'],
        'scheduledDate' => $r['scheduled_date'],
        'completedDate' => $r['completed_date'],
        'status' => $r['status'],
        'priority' => $r['priority'],
        'wellId' => $r['well_id'],
        'wellName' => $r['well_name'],
        'targetCoordinates' => decodeJsonField($r['target_coordinates'], [-6.1754, 106.8272]),
        'coordinates' => $r['coordinates'],
        'citizenReporterName' => $r['citizen_reporter_name'],
        'citizenIssueType' => $r['citizen_issue_type'],
        'citizenDescription' => $r['citizen_description'],
        'citizenPhotoUrl' => $r['citizen_photo_url'],
        'adminAiAnalysis' => decodeJsonField($r['admin_ai_analysis'], null),
        'adminNotes' => $r['admin_notes'],
        'instructions' => $r['instructions'],
        'completedChecklist' => decodeJsonField($r['completed_checklist'], null),
        'verificationResult' => decodeJsonField($r['verification_result'], null),
    ];
    return mergeExtra($known, $r['extra_json'] ?? null);
}

function mapMaintenanceRow(array $r): array {
    $known = [
        'id' => $r['id'],
        'wellId' => $r['well_id'],
        'wellName' => $r['well_name'],
        'district' => $r['district'],
        'location' => $r['location'],
        'reportDate' => $r['report_date'],
        'targetCompletion' => $r['target_completion'],
        'completionDate' => $r['completion_date'],
        'status' => $r['status'],
        'priority' => $r['priority'],
        'assignedTeam' => $r['assigned_team'],
        'assignedTechnicianId' => $r['assigned_technician_id'],
        'leadTechnician' => $r['lead_technician'],
        'actionType' => $r['action_type'],
        'issueDescription' => $r['issue_description'],
        'beforePhoto' => $r['before_photo'],
        'afterPhoto' => $r['after_photo'],
        'progressPercent' => (int)$r['progress_percent'],
        'sourceType' => $r['source_type'],
        'linkedAiAnalysisId' => $r['linked_ai_analysis_id'],
        'linkedReportId' => $r['linked_report_id'],
        'linkedPatrolId' => $r['linked_patrol_id'],
        'inspectorSummary' => $r['inspector_summary'],
        'aiSummary' => $r['ai_summary'],
        'activityLog' => decodeJsonField($r['activity_log'], []),
        'notes' => $r['notes'],
        'resolutionNotes' => $r['resolution_notes'],
        'adminVerifiedBy' => $r['admin_verified_by'],
        'adminVerifiedAt' => $r['admin_verified_at'],
    ];
    return mergeExtra($known, $r['extra_json'] ?? null);
}

function syncWells(PDO $pdo, array $wells): void {
    $stmt = $pdo->prepare(
        'INSERT INTO wells (id, name, code, district, subdistrict, address, latitude, longitude, depth_meters, diameter_cm, install_year, type, current_condition, priority_level, flood_vulnerability, last_inspected, inspector_name, notes, photo_url, maintenance_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name), code = VALUES(code), district = VALUES(district), subdistrict = VALUES(subdistrict),
           address = VALUES(address), latitude = VALUES(latitude), longitude = VALUES(longitude),
           depth_meters = VALUES(depth_meters), diameter_cm = VALUES(diameter_cm), install_year = VALUES(install_year),
           type = VALUES(type), current_condition = VALUES(current_condition), priority_level = VALUES(priority_level),
           flood_vulnerability = VALUES(flood_vulnerability), last_inspected = VALUES(last_inspected),
           inspector_name = VALUES(inspector_name), notes = VALUES(notes), photo_url = VALUES(photo_url),
           maintenance_status = VALUES(maintenance_status)'
    );
    foreach ($wells as $w) {
        $coords = $w['coordinates'] ?? [-6.1754, 106.8272];
        $stmt->execute([
            $w['id'],
            $w['name'] ?? '',
            $w['code'] ?? '',
            $w['district'] ?? '',
            $w['subdistrict'] ?? null,
            $w['address'] ?? null,
            (float)($coords[0] ?? -6.1754),
            (float)($coords[1] ?? 106.8272),
            $w['depthMeters'] ?? null,
            $w['diameterCm'] ?? null,
            $w['installYear'] ?? null,
            $w['type'] ?? null,
            $w['currentCondition'] ?? null,
            $w['priorityLevel'] ?? null,
            $w['floodVulnerability'] ?? null,
            $w['lastInspected'] ?? null,
            $w['inspectorName'] ?? null,
            $w['notes'] ?? null,
            $w['photoUrl'] ?? null,
            $w['maintenanceStatus'] ?? null,
        ]);
    }
}

function syncInspections(PDO $pdo, array $items): void {
    $pdo->exec('DELETE FROM inspections');
    if (empty($items)) return;
    $knownKeys = ['id','wellId','wellName','district','date','inspector','result','condition','confidence','status','verificationNote','blockageTypes','notes','photoUrl','aiAnalysisId','sourceRole','linkedReportId'];
    $stmt = $pdo->prepare(
        'INSERT INTO inspections (id, well_id, well_name, district, date, inspector, result, condition_label, confidence, status, verification_note, blockage_types, notes, photo_url, ai_analysis_id, source_role, linked_report_id, extra_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($items as $i) {
        $stmt->execute([
            $i['id'], $i['wellId'] ?? null, $i['wellName'] ?? null, $i['district'] ?? null, $i['date'] ?? null,
            $i['inspector'] ?? null, $i['result'] ?? null, $i['condition'] ?? null, $i['confidence'] ?? null,
            $i['status'] ?? null, $i['verificationNote'] ?? null, encodeJsonField($i['blockageTypes'] ?? []),
            $i['notes'] ?? null, $i['photoUrl'] ?? null, $i['aiAnalysisId'] ?? null, $i['sourceRole'] ?? null,
            $i['linkedReportId'] ?? null, buildExtra($i, $knownKeys)
        ]);
    }
}

function syncAiAnalyses(PDO $pdo, array $items): void {
    $pdo->exec('DELETE FROM ai_analyses');
    if (empty($items)) return;
    $knownKeys = ['id','sourceRole','submittedById','submittedByName','wellId','wellName','district','locationLabel','photoUrl','detectedIssue','classification','severity','confidence','confidenceScore','features','recommendation','notes','linkedReportId','linkedPatrolId','linkedMaintenanceId','status','createdAt','reviewedAt','reviewedBy','adminDecisionNotes'];
    $stmt = $pdo->prepare(
        'INSERT INTO ai_analyses (id, source_role, submitted_by_id, submitted_by_name, well_id, well_name, district, location_label, photo_url, detected_issue, classification, severity, confidence, confidence_score, features, recommendation, notes, linked_report_id, linked_patrol_id, linked_maintenance_id, status, created_at, reviewed_at, reviewed_by, admin_decision_notes, extra_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($items as $a) {
        $stmt->execute([
            $a['id'], $a['sourceRole'] ?? null, $a['submittedById'] ?? null, $a['submittedByName'] ?? null,
            $a['wellId'] ?? null, $a['wellName'] ?? null, $a['district'] ?? null, $a['locationLabel'] ?? null,
            $a['photoUrl'] ?? null, $a['detectedIssue'] ?? null, $a['classification'] ?? null, $a['severity'] ?? null,
            $a['confidence'] ?? null, $a['confidenceScore'] ?? null, encodeJsonField($a['features'] ?? []),
            $a['recommendation'] ?? null, $a['notes'] ?? null, $a['linkedReportId'] ?? null,
            $a['linkedPatrolId'] ?? null, $a['linkedMaintenanceId'] ?? null, $a['status'] ?? null,
            $a['createdAt'] ?? null, $a['reviewedAt'] ?? null, $a['reviewedBy'] ?? null,
            $a['adminDecisionNotes'] ?? null, buildExtra($a, $knownKeys)
        ]);
    }
}

function syncCommunityReports(PDO $pdo, array $items): void {
    $pdo->exec('DELETE FROM community_reports');
    if (empty($items)) return;
    $knownKeys = ['id','reporterId','reporterName','reporterEmail','reporterPhone','wellId','wellName','district','subdistrict','address','coordinates','issueType','urgency','description','photoUrl','status','submittedAt','timestamp','verifiedAt','verifiedBy','resolvedAt','adminNotes','adminAiAnalysis','inspectorVerification','linkedPatrolId','linkedMaintenanceId','assignedInspectorId','assignedInspector','assignedTechnicianId','assignedTechnician','technicianAfterPhoto','technicianNotes'];
    $stmt = $pdo->prepare(
        'INSERT INTO community_reports (id, reporter_id, reporter_name, reporter_email, reporter_phone, well_id, well_name, district, subdistrict, address, coordinates, issue_type, urgency, description, photo_url, status, submitted_at, timestamp, verified_at, verified_by, resolved_at, admin_notes, admin_ai_analysis, inspector_verification, linked_patrol_id, linked_maintenance_id, assigned_inspector_id, assigned_inspector, assigned_technician_id, assigned_technician, technician_after_photo, technician_notes, extra_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($items as $r) {
        $stmt->execute([
            $r['id'], $r['reporterId'] ?? null, $r['reporterName'] ?? null, $r['reporterEmail'] ?? null,
            $r['reporterPhone'] ?? null, $r['wellId'] ?? null, $r['wellName'] ?? null, $r['district'] ?? null,
            $r['subdistrict'] ?? null, $r['address'] ?? null, is_array($r['coordinates'] ?? null) ? implode(', ', $r['coordinates']) : ($r['coordinates'] ?? null),
            $r['issueType'] ?? null, $r['urgency'] ?? null, $r['description'] ?? null, $r['photoUrl'] ?? null,
            $r['status'] ?? null, $r['submittedAt'] ?? null, $r['timestamp'] ?? null, $r['verifiedAt'] ?? null,
            $r['verifiedBy'] ?? null, $r['resolvedAt'] ?? null, $r['adminNotes'] ?? null,
            encodeJsonField($r['adminAiAnalysis'] ?? null), encodeJsonField($r['inspectorVerification'] ?? null),
            $r['linkedPatrolId'] ?? null, $r['linkedMaintenanceId'] ?? null, $r['assignedInspectorId'] ?? null,
            $r['assignedInspector'] ?? null, $r['assignedTechnicianId'] ?? null, $r['assignedTechnician'] ?? null,
            $r['technicianAfterPhoto'] ?? null, $r['technicianNotes'] ?? null, buildExtra($r, $knownKeys)
        ]);
    }
}

function syncPatrolTasks(PDO $pdo, array $items): void {
    $pdo->exec('DELETE FROM patrol_tasks');
    if (empty($items)) return;
    $knownKeys = ['id','linkedReportId','inspectorId','inspectorName','assignedInspector','title','district','location','scheduledDate','completedDate','status','priority','wellId','wellName','targetCoordinates','coordinates','citizenReporterName','citizenIssueType','citizenDescription','citizenPhotoUrl','adminAiAnalysis','adminNotes','instructions','completedChecklist','verificationResult'];
    $stmt = $pdo->prepare(
        'INSERT INTO patrol_tasks (id, linked_report_id, inspector_id, inspector_name, assigned_inspector, title, district, location, scheduled_date, completed_date, status, priority, well_id, well_name, target_coordinates, coordinates, citizen_reporter_name, citizen_issue_type, citizen_description, citizen_photo_url, admin_ai_analysis, admin_notes, instructions, completed_checklist, verification_result, extra_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($items as $t) {
        $stmt->execute([
            $t['id'], $t['linkedReportId'] ?? null, $t['inspectorId'] ?? null, $t['inspectorName'] ?? null,
            $t['assignedInspector'] ?? null, $t['title'] ?? null, $t['district'] ?? null, $t['location'] ?? null,
            $t['scheduledDate'] ?? null, $t['completedDate'] ?? null, $t['status'] ?? null, $t['priority'] ?? null,
            $t['wellId'] ?? null, $t['wellName'] ?? null, encodeJsonField($t['targetCoordinates'] ?? [-6.1754, 106.8272]),
            is_array($t['coordinates'] ?? null) ? implode(', ', $t['coordinates']) : ($t['coordinates'] ?? null),
            $t['citizenReporterName'] ?? null, $t['citizenIssueType'] ?? null, $t['citizenDescription'] ?? null,
            $t['citizenPhotoUrl'] ?? null, encodeJsonField($t['adminAiAnalysis'] ?? null), $t['adminNotes'] ?? null,
            $t['instructions'] ?? null, encodeJsonField($t['completedChecklist'] ?? null),
            encodeJsonField($t['verificationResult'] ?? null), buildExtra($t, $knownKeys)
        ]);
    }
}

function syncMaintenance(PDO $pdo, array $items): void {
    $pdo->exec('DELETE FROM maintenance_orders');
    if (empty($items)) return;
    $knownKeys = ['id','wellId','wellName','district','location','reportDate','targetCompletion','completionDate','status','priority','assignedTeam','assignedTechnicianId','leadTechnician','actionType','issueDescription','beforePhoto','afterPhoto','progressPercent','sourceType','linkedAiAnalysisId','linkedReportId','linkedPatrolId','inspectorSummary','aiSummary','activityLog','notes','resolutionNotes','adminVerifiedBy','adminVerifiedAt'];
    $stmt = $pdo->prepare(
        'INSERT INTO maintenance_orders (id, well_id, well_name, district, location, report_date, target_completion, completion_date, status, priority, assigned_team, assigned_technician_id, lead_technician, action_type, issue_description, before_photo, after_photo, progress_percent, source_type, linked_ai_analysis_id, linked_report_id, linked_patrol_id, inspector_summary, ai_summary, activity_log, notes, resolution_notes, admin_verified_by, admin_verified_at, extra_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($items as $m) {
        $stmt->execute([
            $m['id'], $m['wellId'] ?? null, $m['wellName'] ?? null, $m['district'] ?? null, $m['location'] ?? null,
            $m['reportDate'] ?? null, $m['targetCompletion'] ?? null, $m['completionDate'] ?? null, $m['status'] ?? null,
            $m['priority'] ?? null, $m['assignedTeam'] ?? null, $m['assignedTechnicianId'] ?? null, $m['leadTechnician'] ?? null,
            $m['actionType'] ?? null, $m['issueDescription'] ?? null, $m['beforePhoto'] ?? null, $m['afterPhoto'] ?? null,
            (int)($m['progressPercent'] ?? 0), $m['sourceType'] ?? null, $m['linkedAiAnalysisId'] ?? null,
            $m['linkedReportId'] ?? null, $m['linkedPatrolId'] ?? null, $m['inspectorSummary'] ?? null,
            $m['aiSummary'] ?? null, encodeJsonField($m['activityLog'] ?? []), $m['notes'] ?? null,
            $m['resolutionNotes'] ?? null, $m['adminVerifiedBy'] ?? null, $m['adminVerifiedAt'] ?? null,
            buildExtra($m, $knownKeys)
        ]);
    }
}

try {
    $pdo = getDbConnection();
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $wells = array_map('mapWellRow', $pdo->query('SELECT * FROM wells ORDER BY id ASC')->fetchAll());
        $floodRiskZones = array_map('mapFloodZoneRow', $pdo->query('SELECT * FROM flood_risk_zones ORDER BY id ASC')->fetchAll());
        $inspections = array_map('mapInspectionRow', $pdo->query('SELECT * FROM inspections ORDER BY created_at DESC')->fetchAll());
        $aiAnalyses = array_map('mapAiAnalysisRow', $pdo->query('SELECT * FROM ai_analyses ORDER BY created_at DESC')->fetchAll());
        $communityReports = array_map('mapCommunityReportRow', $pdo->query('SELECT * FROM community_reports ORDER BY submitted_at DESC')->fetchAll());
        $patrolTasks = array_map('mapPatrolTaskRow', $pdo->query('SELECT * FROM patrol_tasks ORDER BY scheduled_date DESC')->fetchAll());
        $maintenance = array_map('mapMaintenanceRow', $pdo->query('SELECT * FROM maintenance_orders ORDER BY report_date DESC')->fetchAll());

        sendJson([
            'success' => true,
            'wells' => $wells,
            'floodRiskZones' => $floodRiskZones,
            'inspections' => $inspections,
            'aiAnalyses' => $aiAnalyses,
            'communityReports' => $communityReports,
            'patrolTasks' => $patrolTasks,
            'maintenance' => $maintenance,
        ]);
    }

    if ($method === 'POST') {
        $body = readJsonBody();
        $action = $body['action'] ?? 'sync';

        $pdo->beginTransaction();

        if ($action === 'reset') {
            $pdo->exec('DELETE FROM inspections');
            $pdo->exec('DELETE FROM ai_analyses');
            $pdo->exec('DELETE FROM community_reports');
            $pdo->exec('DELETE FROM patrol_tasks');
            $pdo->exec('DELETE FROM maintenance_orders');
            $pdo->commit();
            sendJson(['success' => true]);
        }

        if (isset($body['wells']) && is_array($body['wells'])) {
            syncWells($pdo, $body['wells']);
        }
        if (isset($body['inspections']) && is_array($body['inspections'])) {
            syncInspections($pdo, $body['inspections']);
        }
        if (isset($body['aiAnalyses']) && is_array($body['aiAnalyses'])) {
            syncAiAnalyses($pdo, $body['aiAnalyses']);
        }
        if (isset($body['communityReports']) && is_array($body['communityReports'])) {
            syncCommunityReports($pdo, $body['communityReports']);
        }
        if (isset($body['patrolTasks']) && is_array($body['patrolTasks'])) {
            syncPatrolTasks($pdo, $body['patrolTasks']);
        }
        if (isset($body['maintenance']) && is_array($body['maintenance'])) {
            syncMaintenance($pdo, $body['maintenance']);
        }

        $pdo->commit();
        sendJson(['success' => true]);
    }

    sendJson(['success' => false, 'error' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendJson(['success' => false, 'error' => $e->getMessage()], 500);
}
