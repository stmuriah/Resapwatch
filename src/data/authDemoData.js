// ============================================================================
// ResapWatch Role-Based Auth & Workflow Demo Data
// ============================================================================

export const USER_ROLES = {
  ADMIN: 'admin',
  INSPECTOR: 'inspector',
  TECHNICIAN: 'technician',
  COMMUNITY: 'community'
};

export const ROLE_LABELS = {
  admin: {
    label: 'Admin',
    title: 'Government Administrator',
    badge: 'ADMIN',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    description: 'Full supervisory authority over DKI Jakarta telemetry, approvals, and personnel.'
  },
  inspector: {
    label: 'Inspector',
    title: 'Government Inspection Team',
    badge: 'FIELD INSPECTOR',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    description: 'Field officer authorized for official GPS aperture inspection and AI optical verification.'
  },
  technician: {
    label: 'Technician',
    title: 'Maintenance Technician',
    badge: 'FIELD TECHNICIAN',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Unit Reaksi Cepat (URC) drainage maintenance and silt dredging specialist.'
  },
  community: {
    label: 'Citizen',
    title: 'Community / Public User',
    badge: 'CITIZEN',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'DKI Jakarta resident reporting local infiltration well and flood conditions.'
  }
};

export const DEMO_USERS = [
  {
    id: 'USR-ADM-01',
    email: 'admin@resapwatch.jakarta.go.id',
    password: 'admin123',
    name: 'Bambang Suryono, S.T.',
    role: USER_ROLES.ADMIN,
    title: 'Head of Urban Hydrology & Infiltration Division',
    department: 'Dinas Sumber Daya Air DKI Jakarta',
    phone: '+62 811-2345-6789',
    assignedDistricts: ['Jakarta Pusat', 'Jakarta Utara', 'Jakarta Barat', 'Jakarta Selatan', 'Jakarta Timur'],
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR-INS-01',
    email: 'inspector@resapwatch.jakarta.go.id',
    password: 'inspect123',
    name: 'Siti Rahmawati',
    role: USER_ROLES.INSPECTOR,
    title: 'Senior Field Hydrology Inspector',
    department: 'Suku Dinas SDA Jakarta Barat & Utara',
    phone: '+62 812-9876-5432',
    assignedDistricts: ['Jakarta Barat', 'Jakarta Utara'],
    badgeId: 'DKI-INS-2024-082',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR-TEC-01',
    email: 'tech@resapwatch.jakarta.go.id',
    password: 'tech123',
    name: 'Rahmat Hidayat',
    role: USER_ROLES.TECHNICIAN,
    title: 'Lead Dredging & Desilting Technician',
    department: 'Unit Reaksi Cepat (URC) Sektor Barat',
    teamName: 'URC SDA Sektor Barat & Utara',
    phone: '+62 813-4567-8901',
    assignedDistricts: ['Jakarta Barat', 'Jakarta Utara'],
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR-COM-01',
    email: 'budi.santoso@gmail.com',
    password: 'warga123',
    name: 'Budi Santoso',
    role: USER_ROLES.COMMUNITY,
    title: 'Community Member (Citizen)',
    district: 'Jakarta Barat',
    subdistrict: 'Rawa Buaya',
    rtRw: 'RT 04 / RW 02',
    phone: '+62 815-1234-5678',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
  }
];

export const DEMO_COMMUNITY_REPORTS = [];

export const DEMO_PATROL_TASKS = [];
