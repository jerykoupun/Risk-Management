import {
  Asset,
  Vulnerability,
  Threat,
  Control,
  AssetVulnerability,
  VulnerabilityThreat,
  ThreatControl,
  MaintenanceSchedule,
  User,
} from '../types';

// Data Pengguna Tiruan
export const mockUsers: User[] = [
  {
    id: 1,
    name: 'John Anderson',
    email: 'admin@siladen.com',
    role: 'admin',
  },
  {
    id: 2,
    name: 'Mike Johnson',
    email: 'tech@siladen.com',
    role: 'technician',
  },
];

// Aset (Studi Kasus Siladen Resort)
export const initialAssets: Asset[] = [
  { id: 1, name: 'AC Unit - Lobby', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 2, name: 'AC Unit - Room 101', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 3, name: 'AC Unit - Room 102', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 4, name: 'AC Unit - Room 103', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 5, name: 'AC Unit - Room 104', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 6, name: 'AC Unit - Room 105', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 7, name: 'AC Unit - Conference Room', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 8, name: 'AC Unit - Restaurant', category: 'AC Units', type: 'Tangible', unit_price: 5000000, quantity: 1, total_value: 5000000 },
  { id: 9, name: 'Industrial Refrigerator', category: 'Kitchen', type: 'Tangible', unit_price: 50000000, quantity: 1, total_value: 50000000 },
  { id: 10, name: 'Commercial Oven', category: 'Kitchen', type: 'Tangible', unit_price: 30000000, quantity: 1, total_value: 30000000 },
  { id: 11, name: 'Dishwasher Industrial', category: 'Kitchen', type: 'Tangible', unit_price: 25000000, quantity: 1, total_value: 25000000 },
  { id: 12, name: 'Food Processor', category: 'Kitchen', type: 'Tangible', unit_price: 15000000, quantity: 2, total_value: 30000000 },
  { id: 13, name: 'Deep Fryer', category: 'Kitchen', type: 'Tangible', unit_price: 12000000, quantity: 2, total_value: 24000000 },
  { id: 14, name: 'Grill Station', category: 'Kitchen', type: 'Tangible', unit_price: 20000000, quantity: 1, total_value: 20000000 },
  { id: 15, name: 'Kitchen Ventilation System', category: 'Kitchen', type: 'Tangible', unit_price: 35000000, quantity: 1, total_value: 35000000 },
  { id: 16, name: 'Prep Tables Stainless', category: 'Kitchen', type: 'Tangible', unit_price: 8000000, quantity: 3, total_value: 24000000 },
  { id: 17, name: 'Freezer Walk-in', category: 'Kitchen', type: 'Tangible', unit_price: 45000000, quantity: 1, total_value: 45000000 },
  { id: 18, name: 'Desktop Computer - Reception', category: 'Computer', type: 'Tangible', unit_price: 10000000, quantity: 1, total_value: 10000000 },
  { id: 19, name: 'Desktop Computer - Admin', category: 'Computer', type: 'Tangible', unit_price: 10000000, quantity: 1, total_value: 10000000 },
  { id: 20, name: 'Generator Backup 50kVA', category: 'Electrical', type: 'Tangible', unit_price: 75000000, quantity: 1, total_value: 75000000 },
  { id: 21, name: 'Transaction Revenue', category: 'Revenue', type: 'Tangible', unit_price: 105000000, quantity: 1, total_value: 105000000 },
  { id: 22, name: 'Data (Liability)', category: 'Data', type: 'Tangible', unit_price: 500000000, quantity: 1, total_value: 500000000 },
  { id: 23, name: 'Reputasi', category: 'Brand', type: 'Intangible', unit_price: 100000000, quantity: 1, total_value: 100000000 },
  { id: 24, name: 'Kenyamanan Tamu', category: 'Experience', type: 'Intangible', unit_price: 50000000, quantity: 1, total_value: 50000000 },
  { id: 25, name: 'Data Pemeliharaan', category: 'Data', type: 'Intangible', unit_price: 20000000, quantity: 1, total_value: 20000000 },
  { id: 26, name: 'Human Capital', category: 'Personnel', type: 'Intangible', unit_price: 150000000, quantity: 1, total_value: 150000000 },
];

// Kerentanan
export const initialVulnerabilities: Vulnerability[] = [
  { id: 1, name: 'Aging Components', description: 'Components nearing end of useful life' },
  { id: 2, name: 'Lack of Regular Maintenance', description: 'Insufficient preventive maintenance schedule' },
  { id: 3, name: 'Electrical Overload Risk', description: 'Circuit capacity near maximum load' },
  { id: 4, name: 'Physical Security Gap', description: 'Inadequate access control or monitoring' },
  { id: 5, name: 'Environmental Exposure', description: 'Exposure to humidity, salt air, or temperature extremes' },
  { id: 6, name: 'No Backup System', description: 'Single point of failure without redundancy' },
];

// Ancaman
export const initialThreats: Threat[] = [
  { id: 1, name: 'Hardware Failure', description: 'Mechanical or electrical component breakdown' },
  { id: 2, name: 'Short Circuit', description: 'Electrical fault causing system damage' },
  { id: 3, name: 'Theft', description: 'Unauthorized removal of assets' },
  { id: 4, name: 'Power Surge', description: 'Voltage spike damaging electronics' },
  { id: 5, name: 'Fire Hazard', description: 'Risk of fire from overheating or electrical fault' },
  { id: 6, name: 'Corrosion Damage', description: 'Material degradation from environmental factors' },
];

// Kontrol
export const initialControls: Control[] = [
  { id: 1, name: 'Preventive Maintenance (3-Monthly)', type: 'Preventive', cost: 15000000, effectiveness: 3, status: 'Active' },
  { id: 2, name: 'Asset Insurance Policy', type: 'Preventive', cost: 25000000, effectiveness: 2, status: 'Active' },
  { id: 3, name: 'Data Backup System', type: 'Preventive', cost: 8000000, effectiveness: 3, status: 'Active' },
  { id: 4, name: 'CCTV Monitoring', type: 'Detective', cost: 20000000, effectiveness: 2, status: 'Active' },
  { id: 5, name: 'Fire Suppression System', type: 'Preventive', cost: 50000000, effectiveness: 3, status: 'Active' },
  { id: 6, name: 'Voltage Stabilizer/UPS', type: 'Preventive', cost: 30000000, effectiveness: 3, status: 'Active' },
  { id: 7, name: 'Access Control System', type: 'Detective', cost: 15000000, effectiveness: 2, status: 'Active' },
  { id: 8, name: 'Environmental Monitoring', type: 'Detective', cost: 10000000, effectiveness: 2, status: 'Pending' },
];

// Pivot: Aset-Kerentanan (Skala Dampak)
export const initialAssetVulnerabilities: AssetVulnerability[] = [
  // Unit AC - Komponen Tua
  { asset_id: 1, vulnerability_id: 1, impact_scale: 2 },
  { asset_id: 2, vulnerability_id: 1, impact_scale: 2 },
  { asset_id: 3, vulnerability_id: 1, impact_scale: 2 },
  { asset_id: 4, vulnerability_id: 1, impact_scale: 2 },
  // Unit AC - Kurang Pemeliharaan
  { asset_id: 1, vulnerability_id: 2, impact_scale: 3 },
  { asset_id: 5, vulnerability_id: 2, impact_scale: 3 },
  { asset_id: 6, vulnerability_id: 2, impact_scale: 3 },
  // Dapur - Paparan Lingkungan
  { asset_id: 9, vulnerability_id: 5, impact_scale: 3 },
  { asset_id: 10, vulnerability_id: 5, impact_scale: 3 },
  { asset_id: 11, vulnerability_id: 5, impact_scale: 2 },
  // Dapur - Beban Listrik Berlebih
  { asset_id: 10, vulnerability_id: 3, impact_scale: 3 },
  { asset_id: 13, vulnerability_id: 3, impact_scale: 2 },
  // Komputer - Tanpa Cadangan
  { asset_id: 18, vulnerability_id: 6, impact_scale: 3 },
  { asset_id: 19, vulnerability_id: 6, impact_scale: 3 },
  // Komputer - Keamanan Fisik
  { asset_id: 18, vulnerability_id: 4, impact_scale: 2 },
  { asset_id: 19, vulnerability_id: 4, impact_scale: 2 },
  // Generator - Komponen Tua
  { asset_id: 20, vulnerability_id: 1, impact_scale: 3 },
];

// Pivot: Kerentanan-Ancaman (Skala Kemungkinan)
export const initialVulnerabilityThreats: VulnerabilityThreat[] = [
  // Komponen Tua -> Kegagalan Perangkat Keras
  { vulnerability_id: 1, threat_id: 1, likelihood_scale: 3 },
  // Kurang Pemeliharaan -> Kegagalan Perangkat Keras
  { vulnerability_id: 2, threat_id: 1, likelihood_scale: 3 },
  // Beban Listrik Berlebih -> Korsleting
  { vulnerability_id: 3, threat_id: 2, likelihood_scale: 2 },
  // Beban Listrik Berlebih -> Bahaya Kebakaran
  { vulnerability_id: 3, threat_id: 5, likelihood_scale: 2 },
  // Celah Keamanan Fisik -> Pencurian
  { vulnerability_id: 4, threat_id: 3, likelihood_scale: 2 },
  // Paparan Lingkungan -> Korosi
  { vulnerability_id: 5, threat_id: 6, likelihood_scale: 2 },
  // Paparan Lingkungan -> Kegagalan Perangkat Keras
  { vulnerability_id: 5, threat_id: 1, likelihood_scale: 2 },
  // Tanpa Cadangan -> Lonjakan Daya
  { vulnerability_id: 6, threat_id: 4, likelihood_scale: 2 },
];

// Pivot: Ancaman-Kontrol
export const initialThreatControls: ThreatControl[] = [
  // Kegagalan Perangkat Keras -> Pemeliharaan Preventif
  { threat_id: 1, control_id: 1, mitigation_scale: 3 },
  // Kegagalan Perangkat Keras -> Asuransi
  { threat_id: 1, control_id: 2, mitigation_scale: 3 },
  // Korsleting -> Penstabil Tegangan
  { threat_id: 2, control_id: 6, mitigation_scale: 3 },
  // Korsleting -> Sistem Pemadam Kebakaran
  { threat_id: 2, control_id: 5, mitigation_scale: 2 },
  // Pencurian -> CCTV
  { threat_id: 3, control_id: 4, mitigation_scale: 3 },
  // Pencurian -> Kontrol Akses
  { threat_id: 3, control_id: 7, mitigation_scale: 2 },
  // Lonjakan Daya -> Penstabil Tegangan
  { threat_id: 4, control_id: 6, mitigation_scale: 3 },
  // Lonjakan Daya -> Cadangan Data
  { threat_id: 4, control_id: 3, mitigation_scale: 3 },
  // Bahaya Kebakaran -> Sistem Pemadam Kebakaran
  { threat_id: 5, control_id: 5, mitigation_scale: 3 },
  // Korosi -> Pemantauan Lingkungan
  { threat_id: 6, control_id: 8, mitigation_scale: 2 },
];

// Jadwal Pemeliharaan
export const initialMaintenanceSchedules: MaintenanceSchedule[] = [
  { id: 1, asset_id: 1,  scheduled_date: '2026-04-20', status: 'Pending',   priority: 'Medium', assigned_to: 'Mike Johnson', notes: 'Quarterly AC filter cleaning and coolant check' },
  { id: 2, asset_id: 2,  scheduled_date: '2026-04-22', status: 'Pending',   priority: 'Low',    assigned_to: 'Mike Johnson', notes: 'Quarterly AC maintenance – Room 101' },
  { id: 3, asset_id: 9,  scheduled_date: '2026-04-18', status: 'Overdue',   priority: 'High',   assigned_to: 'Mike Johnson', notes: 'Refrigerator compressor inspection' },
  { id: 4, asset_id: 10, scheduled_date: '2026-04-25', status: 'Pending',   priority: 'Medium', assigned_to: 'Mike Johnson', notes: 'Oven heating element check' },
  { id: 5, asset_id: 20, scheduled_date: '2026-04-16', status: 'Overdue',   priority: 'High',   assigned_to: 'Mike Johnson', notes: 'Generator oil change and load test' },
  { id: 6, asset_id: 18, scheduled_date: '2026-05-01', status: 'Pending',   priority: 'Low',    assigned_to: 'Mike Johnson', notes: 'Computer hardware diagnostics and cleaning' },
];
