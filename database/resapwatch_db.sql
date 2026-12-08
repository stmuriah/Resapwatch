-- ============================================================================
-- ResapWatch Unified Relational Database Schema (ERD Ready)
-- Database: resapwatch_db
-- Engine: InnoDB (Full Foreign Key Constraints & Referential Integrity)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `resapwatch_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `resapwatch_db`;

-- ----------------------------------------------------------------------------
-- 1. Table: flood_risk_zones (Master Zona Risiko Banjir)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `flood_risk_zones` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `zone_name` VARCHAR(191) NOT NULL,
  `district` VARCHAR(100) NOT NULL,
  `risk_level` VARCHAR(50) NOT NULL,
  `vulnerability_score` INT NOT NULL,
  `critical_factors` TEXT DEFAULT NULL,
  `active_wells_count` INT NOT NULL DEFAULT 0,
  `blocked_wells_count` INT NOT NULL DEFAULT 0,
  `last_major_flood` VARCHAR(100) DEFAULT NULL,
  `recommended_action` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_zone_name` (`zone_name`),
  KEY `idx_zones_district` (`district`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Table: users (Master Akun & Role Pengguna)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `role` ENUM('admin', 'inspector', 'technician', 'community') NOT NULL,
  `title` VARCHAR(150) DEFAULT NULL,
  `department` VARCHAR(191) DEFAULT NULL,
  `team_name` VARCHAR(191) DEFAULT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `district` VARCHAR(100) DEFAULT NULL,
  `subdistrict` VARCHAR(100) DEFAULT NULL,
  `rt_rw` VARCHAR(50) DEFAULT NULL,
  `badge_id` VARCHAR(64) DEFAULT NULL,
  `assigned_districts` TEXT DEFAULT NULL,
  `avatar` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Table: wells (Master Sumur Resapan -> flood_risk_zones, users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `wells` (
  `id` VARCHAR(64) NOT NULL,
  `zone_id` INT DEFAULT NULL,
  `inspector_id` VARCHAR(64) DEFAULT NULL,
  `name` VARCHAR(191) NOT NULL,
  `code` VARCHAR(64) NOT NULL,
  `district` VARCHAR(100) NOT NULL,
  `subdistrict` VARCHAR(100) DEFAULT NULL,
  `address` VARCHAR(255) DEFAULT NULL,
  `latitude` DOUBLE NOT NULL,
  `longitude` DOUBLE NOT NULL,
  `depth_meters` DOUBLE DEFAULT NULL,
  `diameter_cm` INT DEFAULT NULL,
  `install_year` INT DEFAULT NULL,
  `type` VARCHAR(120) DEFAULT NULL,
  `current_condition` VARCHAR(100) DEFAULT NULL,
  `priority_level` VARCHAR(50) DEFAULT NULL,
  `flood_vulnerability` VARCHAR(50) DEFAULT NULL,
  `last_inspected` VARCHAR(32) DEFAULT NULL,
  `inspector_name` VARCHAR(150) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `photo_url` LONGTEXT DEFAULT NULL,
  `maintenance_status` VARCHAR(64) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wells_code` (`code`),
  KEY `idx_wells_zone` (`zone_id`),
  KEY `idx_wells_inspector` (`inspector_id`),
  CONSTRAINT `fk_wells_zone` FOREIGN KEY (`zone_id`) REFERENCES `flood_risk_zones` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_wells_inspector` FOREIGN KEY (`inspector_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Table: community_reports (Laporan Warga -> users, wells)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `community_reports` (
  `id` VARCHAR(64) NOT NULL,
  `reporter_id` VARCHAR(64) DEFAULT NULL,
  `reporter_name` VARCHAR(150) DEFAULT NULL,
  `reporter_email` VARCHAR(191) DEFAULT NULL,
  `reporter_phone` VARCHAR(50) DEFAULT NULL,
  `well_id` VARCHAR(64) DEFAULT NULL,
  `well_name` VARCHAR(191) DEFAULT NULL,
  `district` VARCHAR(100) DEFAULT NULL,
  `subdistrict` VARCHAR(100) DEFAULT NULL,
  `address` VARCHAR(255) DEFAULT NULL,
  `coordinates` VARCHAR(100) DEFAULT NULL,
  `issue_type` VARCHAR(120) DEFAULT NULL,
  `urgency` VARCHAR(50) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `photo_url` LONGTEXT DEFAULT NULL,
  `status` VARCHAR(120) DEFAULT NULL,
  `submitted_at` VARCHAR(64) DEFAULT NULL,
  `timestamp` VARCHAR(64) DEFAULT NULL,
  `verified_at` VARCHAR(64) DEFAULT NULL,
  `verified_by` VARCHAR(150) DEFAULT NULL,
  `resolved_at` VARCHAR(64) DEFAULT NULL,
  `admin_notes` TEXT DEFAULT NULL,
  `admin_ai_analysis` LONGTEXT DEFAULT NULL,
  `inspector_verification` LONGTEXT DEFAULT NULL,
  `linked_patrol_id` VARCHAR(64) DEFAULT NULL,
  `linked_maintenance_id` VARCHAR(64) DEFAULT NULL,
  `assigned_inspector_id` VARCHAR(64) DEFAULT NULL,
  `assigned_inspector` VARCHAR(150) DEFAULT NULL,
  `assigned_technician_id` VARCHAR(64) DEFAULT NULL,
  `assigned_technician` VARCHAR(150) DEFAULT NULL,
  `technician_after_photo` LONGTEXT DEFAULT NULL,
  `technician_notes` TEXT DEFAULT NULL,
  `extra_json` LONGTEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_reports_reporter` (`reporter_id`),
  KEY `idx_reports_well` (`well_id`),
  KEY `idx_reports_inspector` (`assigned_inspector_id`),
  KEY `idx_reports_technician` (`assigned_technician_id`),
  CONSTRAINT `fk_reports_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_reports_well` FOREIGN KEY (`well_id`) REFERENCES `wells` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_reports_inspector` FOREIGN KEY (`assigned_inspector_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_reports_technician` FOREIGN KEY (`assigned_technician_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Table: patrol_tasks (Tugas Patroli -> community_reports, users, wells)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `patrol_tasks` (
  `id` VARCHAR(64) NOT NULL,
  `linked_report_id` VARCHAR(64) DEFAULT NULL,
  `inspector_id` VARCHAR(64) DEFAULT NULL,
  `inspector_name` VARCHAR(150) DEFAULT NULL,
  `assigned_inspector` VARCHAR(150) DEFAULT NULL,
  `title` VARCHAR(255) DEFAULT NULL,
  `district` VARCHAR(100) DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `scheduled_date` VARCHAR(32) DEFAULT NULL,
  `completed_date` VARCHAR(64) DEFAULT NULL,
  `status` VARCHAR(64) DEFAULT NULL,
  `priority` VARCHAR(50) DEFAULT NULL,
  `well_id` VARCHAR(64) DEFAULT NULL,
  `well_name` VARCHAR(191) DEFAULT NULL,
  `target_coordinates` VARCHAR(100) DEFAULT NULL,
  `coordinates` VARCHAR(100) DEFAULT NULL,
  `citizen_reporter_name` VARCHAR(150) DEFAULT NULL,
  `citizen_issue_type` VARCHAR(120) DEFAULT NULL,
  `citizen_description` TEXT DEFAULT NULL,
  `citizen_photo_url` LONGTEXT DEFAULT NULL,
  `admin_ai_analysis` LONGTEXT DEFAULT NULL,
  `admin_notes` TEXT DEFAULT NULL,
  `instructions` TEXT DEFAULT NULL,
  `completed_checklist` LONGTEXT DEFAULT NULL,
  `verification_result` LONGTEXT DEFAULT NULL,
  `extra_json` LONGTEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_patrol_report` (`linked_report_id`),
  KEY `idx_patrol_inspector` (`inspector_id`),
  KEY `idx_patrol_well` (`well_id`),
  CONSTRAINT `fk_patrol_report` FOREIGN KEY (`linked_report_id`) REFERENCES `community_reports` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_patrol_inspector` FOREIGN KEY (`inspector_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_patrol_well` FOREIGN KEY (`well_id`) REFERENCES `wells` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Table: ai_analyses (Analisis AI -> users, wells, community_reports, patrol_tasks)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ai_analyses` (
  `id` VARCHAR(64) NOT NULL,
  `source_role` VARCHAR(50) DEFAULT NULL,
  `submitted_by_id` VARCHAR(64) DEFAULT NULL,
  `submitted_by_name` VARCHAR(150) DEFAULT NULL,
  `well_id` VARCHAR(64) DEFAULT NULL,
  `well_name` VARCHAR(191) DEFAULT NULL,
  `district` VARCHAR(100) DEFAULT NULL,
  `location_label` VARCHAR(255) DEFAULT NULL,
  `photo_url` LONGTEXT DEFAULT NULL,
  `detected_issue` TEXT DEFAULT NULL,
  `classification` VARCHAR(120) DEFAULT NULL,
  `severity` VARCHAR(50) DEFAULT NULL,
  `confidence` VARCHAR(64) DEFAULT NULL,
  `confidence_score` DOUBLE DEFAULT NULL,
  `features` TEXT DEFAULT NULL,
  `recommendation` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `linked_report_id` VARCHAR(64) DEFAULT NULL,
  `linked_patrol_id` VARCHAR(64) DEFAULT NULL,
  `linked_maintenance_id` VARCHAR(64) DEFAULT NULL,
  `status` VARCHAR(100) DEFAULT NULL,
  `created_at` VARCHAR(64) DEFAULT NULL,
  `reviewed_at` VARCHAR(64) DEFAULT NULL,
  `reviewed_by` VARCHAR(150) DEFAULT NULL,
  `admin_decision_notes` TEXT DEFAULT NULL,
  `extra_json` LONGTEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ai_submitted_by` (`submitted_by_id`),
  KEY `idx_ai_well` (`well_id`),
  KEY `idx_ai_report` (`linked_report_id`),
  KEY `idx_ai_patrol` (`linked_patrol_id`),
  CONSTRAINT `fk_ai_submitted_by` FOREIGN KEY (`submitted_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_ai_well` FOREIGN KEY (`well_id`) REFERENCES `wells` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_ai_report` FOREIGN KEY (`linked_report_id`) REFERENCES `community_reports` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_ai_patrol` FOREIGN KEY (`linked_patrol_id`) REFERENCES `patrol_tasks` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Table: inspections (Audit Inspeksi -> wells, users, ai_analyses, community_reports)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `inspections` (
  `id` VARCHAR(64) NOT NULL,
  `well_id` VARCHAR(64) DEFAULT NULL,
  `inspector_id` VARCHAR(64) DEFAULT NULL,
  `well_name` VARCHAR(191) DEFAULT NULL,
  `district` VARCHAR(100) DEFAULT NULL,
  `date` VARCHAR(32) DEFAULT NULL,
  `inspector` VARCHAR(150) DEFAULT NULL,
  `result` VARCHAR(100) DEFAULT NULL,
  `condition_label` VARCHAR(100) DEFAULT NULL,
  `confidence` VARCHAR(100) DEFAULT NULL,
  `status` VARCHAR(100) DEFAULT NULL,
  `verification_note` TEXT DEFAULT NULL,
  `blockage_types` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `photo_url` LONGTEXT DEFAULT NULL,
  `ai_analysis_id` VARCHAR(64) DEFAULT NULL,
  `source_role` VARCHAR(50) DEFAULT NULL,
  `linked_report_id` VARCHAR(64) DEFAULT NULL,
  `extra_json` LONGTEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_inspections_well` (`well_id`),
  KEY `idx_inspections_inspector` (`inspector_id`),
  KEY `idx_inspections_ai` (`ai_analysis_id`),
  KEY `idx_inspections_report` (`linked_report_id`),
  CONSTRAINT `fk_inspections_well` FOREIGN KEY (`well_id`) REFERENCES `wells` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_inspections_inspector` FOREIGN KEY (`inspector_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_inspections_ai` FOREIGN KEY (`ai_analysis_id`) REFERENCES `ai_analyses` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_inspections_report` FOREIGN KEY (`linked_report_id`) REFERENCES `community_reports` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Table: maintenance_orders (Perbaikan Teknisi -> wells, users, ai_analyses, community_reports, patrol_tasks)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `maintenance_orders` (
  `id` VARCHAR(64) NOT NULL,
  `well_id` VARCHAR(64) DEFAULT NULL,
  `well_name` VARCHAR(191) DEFAULT NULL,
  `district` VARCHAR(100) DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `report_date` VARCHAR(32) DEFAULT NULL,
  `target_completion` VARCHAR(32) DEFAULT NULL,
  `completion_date` VARCHAR(32) DEFAULT NULL,
  `status` VARCHAR(64) DEFAULT NULL,
  `priority` VARCHAR(50) DEFAULT NULL,
  `assigned_team` VARCHAR(150) DEFAULT NULL,
  `assigned_technician_id` VARCHAR(64) DEFAULT NULL,
  `lead_technician` VARCHAR(150) DEFAULT NULL,
  `action_type` VARCHAR(191) DEFAULT NULL,
  `issue_description` TEXT DEFAULT NULL,
  `before_photo` LONGTEXT DEFAULT NULL,
  `after_photo` LONGTEXT DEFAULT NULL,
  `progress_percent` INT NOT NULL DEFAULT 0,
  `source_type` VARCHAR(64) DEFAULT NULL,
  `linked_ai_analysis_id` VARCHAR(64) DEFAULT NULL,
  `linked_report_id` VARCHAR(64) DEFAULT NULL,
  `linked_patrol_id` VARCHAR(64) DEFAULT NULL,
  `inspector_summary` TEXT DEFAULT NULL,
  `ai_summary` TEXT DEFAULT NULL,
  `activity_log` LONGTEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `resolution_notes` TEXT DEFAULT NULL,
  `admin_verified_by` VARCHAR(150) DEFAULT NULL,
  `admin_verified_at` VARCHAR(64) DEFAULT NULL,
  `extra_json` LONGTEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_maintenance_well` (`well_id`),
  KEY `idx_maintenance_technician` (`assigned_technician_id`),
  KEY `idx_maintenance_ai` (`linked_ai_analysis_id`),
  KEY `idx_maintenance_report` (`linked_report_id`),
  KEY `idx_maintenance_patrol` (`linked_patrol_id`),
  CONSTRAINT `fk_maintenance_well` FOREIGN KEY (`well_id`) REFERENCES `wells` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_maintenance_technician` FOREIGN KEY (`assigned_technician_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_maintenance_ai` FOREIGN KEY (`linked_ai_analysis_id`) REFERENCES `ai_analyses` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_maintenance_report` FOREIGN KEY (`linked_report_id`) REFERENCES `community_reports` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_maintenance_patrol` FOREIGN KEY (`linked_patrol_id`) REFERENCES `patrol_tasks` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Seed Data: flood_risk_zones
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `flood_risk_zones`
  (`id`, `zone_name`, `district`, `risk_level`, `vulnerability_score`, `critical_factors`, `active_wells_count`, `blocked_wells_count`, `last_major_flood`, `recommended_action`)
VALUES
  (1, 'Koridor Cengkareng - Kalideres', 'Jakarta Barat', 'High', 88, '["Elevasi rendah","Kerapatan limpasan jalan","Sedimen saluran tinggi"]', 14, 6, 'Feb 2025 (40-70cm)', 'Percepat pengerukan sedimen lumpur dan dedaunan sebelum puncak musim hujan.'),
  (2, 'Pesisir Penjaringan - Muara Baru', 'Jakarta Utara', 'High', 92, '["Penurunan muka tanah","Pasang rob laut","Ketergantungan polder"]', 18, 8, 'Nov 2025 (30-60cm)', 'Kuras sedimen grill sumur resapan di tepi jalan akses pemukiman.'),
  (3, 'Bantaran Kampung Melayu - Cawang', 'Jakarta Timur', 'High', 84, '["Jalur luapan Ciliwung","Permukaan kedap air tinggi"]', 12, 5, 'Jan 2025 (60-120cm)', 'Prioritaskan pembersihan jeruji inlet tepi flyover dan jalan raya.'),
  (4, 'Cipinang Melayu - Makasar Basin', 'Jakarta Timur', 'High', 81, '["Cekungan alami kali Sunter","Limpasan jalan arteri"]', 10, 4, 'Mar 2025 (50-90cm)', 'Bebaskan chamber resapan dari timbunan lumpur basah dan ranting.'),
  (5, 'Kemayoran Eks Bandara', 'Jakarta Pusat', 'Medium', 56, '["Tangkapan aspal lebar","Titik rendah underpass"]', 15, 2, 'Feb 2024 (20-40cm)', 'Rutin bersihkan dedaunan gugur dari penutup jeruji beton.'),
  (6, 'Tebet - Pancoran Corridor', 'Jakarta Selatan', 'Low', 34, '["Retensi alami taman kota","Topografi lebih tinggi"]', 16, 1, 'Jan 2023 (15cm)', 'Jaga jadwal kontrol kebersihan daun gugur dua mingguan.');

-- ----------------------------------------------------------------------------
-- Seed Data: users
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `users`
  (`id`, `email`, `password`, `name`, `role`, `title`, `department`, `team_name`, `phone`, `district`, `subdistrict`, `rt_rw`, `badge_id`, `assigned_districts`, `avatar`)
VALUES
  ('USR-ADM-01', 'admin@resapwatch.jakarta.go.id', 'admin123', 'Bambang Suryono, S.T.', 'admin', 'Head of Urban Hydrology & Infiltration Division', 'Dinas Sumber Daya Air DKI Jakarta', NULL, '+62 811-2345-6789', NULL, NULL, NULL, NULL, '["Jakarta Pusat","Jakarta Utara","Jakarta Barat","Jakarta Selatan","Jakarta Timur"]', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'),
  ('USR-INS-01', 'inspector@resapwatch.jakarta.go.id', 'inspect123', 'Siti Rahmawati', 'inspector', 'Senior Field Hydrology Inspector', 'Suku Dinas SDA Jakarta Barat & Utara', NULL, '+62 812-9876-5432', NULL, NULL, NULL, 'DKI-INS-2024-082', '["Jakarta Barat","Jakarta Utara"]', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'),
  ('USR-TEC-01', 'tech@resapwatch.jakarta.go.id', 'tech123', 'Rahmat Hidayat', 'technician', 'Lead Dredging & Desilting Technician', 'Unit Reaksi Cepat (URC) Sektor Barat', 'URC SDA Sektor Barat & Utara', '+62 813-4567-8901', NULL, NULL, NULL, NULL, '["Jakarta Barat","Jakarta Utara"]', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'),
  ('USR-COM-01', 'budi.santoso@gmail.com', 'warga123', 'Budi Santoso', 'community', 'Community Member (Citizen)', NULL, NULL, '+62 815-1234-5678', 'Jakarta Barat', 'Rawa Buaya', 'RT 04 / RW 02', NULL, NULL, 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80');

-- ----------------------------------------------------------------------------
-- Seed Data: wells (linked to flood_risk_zones & users)
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `wells`
  (`id`, `zone_id`, `inspector_id`, `name`, `code`, `district`, `subdistrict`, `address`, `latitude`, `longitude`, `depth_meters`, `diameter_cm`, `install_year`, `type`, `current_condition`, `priority_level`, `flood_vulnerability`, `last_inspected`, `inspector_name`, `notes`, `photo_url`, `maintenance_status`)
VALUES
  ('RW-JKT-001', 1, NULL, 'Sumur Resapan Rawa Buaya RW 02', 'SR-JB-RB-02', 'Jakarta Barat', 'Cengkareng', 'Jl. Daan Mogot KM 12, Kel. Rawa Buaya', -6.1585, 106.7328, 3.2, 100, 2022, 'Modular Perforated Concrete', 'Visible Blockage', 'High', 'High', '2026-11-12', 'Andi Prasetyo', 'Timbunan lumpur basah, daun busuk, dan ranting menutupi lubang chamber sumur resapan.', NULL, 'In Progress'),
  ('RW-JKT-002', 2, 'USR-INS-01', 'Sumur Resapan Penjaringan Blok B', 'SR-JU-PJ-14', 'Jakarta Utara', 'Penjaringan', 'Jl. Pluit Raya Selatan No. 45', -6.1265, 106.7912, 2.8, 120, 2021, 'Gravel-Filled Infiltration Trench', 'Visible Blockage', 'High', 'High', '2026-11-14', 'Siti Rahmawati', 'Grill besi lingkaran tertutup daun kering dan tanah sedimen mengering di sekeliling cor.', NULL, 'Pending'),
  ('RW-JKT-003', 5, NULL, 'Sumur Resapan Menteng Taman Suropati', 'SR-JP-MT-08', 'Jakarta Pusat', 'Menteng', 'Kawasan Taman Suropati RT 05 / RW 01', -6.1994, 106.8327, 4, 80, 2023, 'Modular Infiltration Basin', 'No Visible Blockage', 'Low', 'Low', '2026-11-10', 'Faisal Tanjung', 'Kondisi sumur resapan bersih di area rumput hijau, lubang bukaan pelat beton terbuka lancar.', NULL, 'Completed'),
  ('RW-JKT-004', 6, NULL, 'Sumur Resapan Tebet Eco Park Utara', 'SR-JS-TB-03', 'Jakarta Selatan', 'Tebet', 'Jl. Tebet Barat Raya, Jalur Hijau No. 12', -6.2361, 106.8532, 3.5, 100, 2022, 'Perforated Concrete Rings', 'No Visible Blockage', 'Low', 'Low', '2026-11-08', 'Andi Prasetyo', 'Tutup pelat beton bulat bersih di taman rumput, tidak ada timbunan sampah penghambat resapan.', NULL, 'Completed'),
  ('RW-JKT-005', 3, NULL, 'Sumur Resapan Kampung Melayu Flyover', 'SR-JT-KM-19', 'Jakarta Timur', 'Jatinegara', 'Kolong Flyover Kampung Melayu RT 11/RW 03', -6.2248, 106.8643, 3, 100, 2020, 'Standard Porous Well', 'Visible Blockage', 'High', 'High', '2026-11-13', 'Reza Mahendra', 'Tumpukan daun kering menumpuk di atas grill besi saluran pinggir jalan dekat bibir sumur.', NULL, 'Pending'),
  ('RW-JKT-006', 1, NULL, 'Sumur Resapan Kebon Jeruk Kedoya', 'SR-JB-KJ-05', 'Jakarta Barat', 'Kebon Jeruk', 'Jl. Kedoya Raya RT 04 / RW 08', -6.1772, 106.7621, 3.1, 100, 2023, 'Modular Infiltration Basin', 'Unclear', 'Provisional', 'Medium', '2026-11-03', 'Dewi Lestari', 'Sumur berjeruji dalam galian batu kerikil memerlukan verifikasi fisik ulang laju peresapan.', NULL, 'Pending'),
  ('RW-JKT-007', 5, 'USR-INS-01', 'Sumur Resapan Kemayoran Angkasa', 'SR-JP-KM-22', 'Jakarta Pusat', 'Kemayoran', 'Jl. Angkasa Raya Jalur Lambat', -6.1542, 106.8481, 3.8, 120, 2021, 'Precast Concrete Chamber', 'Visible Blockage', 'Medium', 'Medium', '2026-11-09', 'Siti Rahmawati', 'Bukaan grill kotak penuh dedaunan gugur dari pepohonan jalur lambat.', NULL, 'Completed'),
  ('RW-JKT-008', 4, NULL, 'Sumur Resapan Cipinang Melayu', 'SR-JT-CP-07', 'Jakarta Timur', 'Makasar', 'Jl. Inspeksi Kali Sunter RT 02 / RW 04', -6.2511, 106.9015, 2.9, 100, 2021, 'Standard Porous Well', 'Visible Blockage', 'High', 'High', '2026-11-11', 'Reza Mahendra', 'Inlet chamber tertutup lumpur pekat dan seresah daun bercampur genangan air.', NULL, 'In Progress'),
  ('RW-JKT-009', 6, NULL, 'Sumur Resapan Cilandak Town Square Area', 'SR-JS-CL-11', 'Jakarta Selatan', 'Cilandak', 'Jl. TB Simatupang Koridor Barat', -6.2941, 106.7989, 4.2, 100, 2024, 'Modular Infiltration Basin', 'No Visible Blockage', 'Low', 'Low', '2026-11-07', 'Faisal Tanjung', 'Pelat beton melingkar terawat rapi di taman rumput, tidak ada sampah yang menyumbat lubang.', NULL, 'Completed'),
  ('RW-JKT-010', 2, NULL, 'Sumur Resapan Pademangan Barat', 'SR-JU-PD-04', 'Jakarta Utara', 'Pademangan', 'Jl. Budi Mulia RT 07 / RW 11', -6.1368, 106.8374, 2.7, 120, 2022, 'Perforated Concrete Rings', 'Visible Blockage', 'High', 'High', '2026-11-15', 'Dewi Lestari', 'Grill inlet tertutup tumpukan daun kering tebal di tepi saluran air jalan.', NULL, 'Pending'),
  ('RW-JKT-011', 1, NULL, 'Sumur Resapan Pesing Poglar', 'SR-JB-PS-16', 'Jakarta Barat', 'Grogol Petamburan', 'Jl. Tubagus Angke RT 09 / RW 05', -6.1511, 106.7725, 3, 100, 2020, 'Standard Porous Well', 'Unclear', 'Provisional', 'High', '2026-10-29', 'Andi Prasetyo', 'Struktur sumur berkerikil dan berjeruji besi kotak perlu cek lapangan lebih lanjut.', NULL, 'Pending'),
  ('RW-JKT-012', 6, 'USR-INS-01', 'Sumur Resapan Pejaten Barat', 'SR-JS-PJ-09', 'Jakarta Selatan', 'Pasar Minggu', 'Jl. Pejaten Barat Raya No. 18', -6.2731, 106.8284, 3.6, 100, 2023, 'Modular Infiltration Basin', 'Visible Blockage', 'Medium', 'Medium', '2026-11-06', 'Siti Rahmawati', 'Jeruji besi lingkaran tertimbun dedaunan kering di area pedestrian.', NULL, 'Completed');
