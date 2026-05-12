// Tipe Data Inti
export interface Asset {
  id: number;
  name: string;
  category: string;
  type: 'Tangible' | 'Intangible';
  unit_price: number;
  quantity: number;
  total_value: number; // dihitung otomatis
}

export interface Vulnerability {
  id: number;
  name: string;
  description: string;
}

export interface Threat {
  id: number;
  name: string;
  description: string;
}

export interface Control {
  id: number;
  name: string;
  type: 'Preventive' | 'Detective';
  cost: number;
  effectiveness: 1 | 2 | 3;
  status: 'Active' | 'Pending' | 'Inactive';
}

// Tabel Pivot
export interface AssetVulnerability {
  asset_id: number;
  vulnerability_id: number;
  impact_scale: 0 | 1 | 2 | 3; // 0=Tidak Relevan, 1=Rendah, 2=Sedang, 3=Tinggi
}

export interface VulnerabilityThreat {
  vulnerability_id: number;
  threat_id: number;
  likelihood_scale: 0 | 1 | 2 | 3; // 0=Tidak Relevan, 1=Rendah, 2=Sedang, 3=Tinggi
}

export interface ThreatControl {
  threat_id: number;
  control_id: number;
  mitigation_scale?: 0 | 1 | 2 | 3; // 0=Tidak Relevan, 1=Rendah, 2=Sedang, 3=Tinggi
}

export interface MaintenanceSchedule {
  id: number;
  asset_id: number;
  scheduled_date: string;
  status: 'Pending' | 'Completed' | 'Overdue';
  notes: string;
  priority?: 'Low' | 'Medium' | 'High';
  /** Nama teknisi (denormalisasi / legacy); disinkron dari user jika ada assigned_to_user_id */
  assigned_to?: string | null;
  /** FK ke users.id — penugasan resmi */
  assigned_to_user_id?: number | null;
  completion_date?: string;
  completion_notes?: string;
}

/** Baris di tabel maintenance_evidence (foto bukti) */
export interface MaintenanceEvidence {
  id: number;
  maintenance_schedule_id: number;
  uploaded_by_user_id: number | null;
  uploaded_by_name?: string | null;
  stored_filename: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  created_at: string;
  /** Path relatif; gabungkan dengan API_BASE untuk <img src> */
  url: string;
}

export interface AuditLog {
  id: number;
  user: string;
  action: string;
  timestamp: string;
}

// Perhitungan Risiko
export interface RiskScore {
  asset_id: number;
  asset_name: string;
  vulnerability_id: number;
  threat_id: number;
  likelihood: 1 | 2 | 3;
  impact: 1 | 2 | 3;
  risk_score: number; // kemungkinan × dampak
  risk_level: 'Low' | 'Medium' | 'High';
}

// Pengguna & Autentikasi
export type UserRole = 'admin' | 'technician';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export type TechnicianOption = Pick<User, 'id' | 'name' | 'email'>;

export interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAdmin: boolean;
  isTechnician: boolean;
}
