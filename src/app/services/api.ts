/**
 * API Client — Siladen Risk Dashboard
 * Semua panggilan ke backend Express + MySQL.
 * Base URL dikonfigurasi via VITE_API_URL di .env (default: http://localhost:3001)
 */

import type {
  Asset,
  Vulnerability,
  Threat,
  Control,
  AssetVulnerability,
  VulnerabilityThreat,
  ThreatControl,
  MaintenanceSchedule,
  MaintenanceEvidence,
  AuditLog,
  User,
  TechnicianOption,
} from '../types';

// ─── Config ───────────────────────────────────────────────────────────────────

export const API_BASE =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_URL) ||
  'http://localhost:3001';

export const AUTH_TOKEN_STORAGE_KEY = 'siladen_auth_token';

export function getAuthToken(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '';
}

export function getAuthHeaders(): Record<string, string> {
  const token = getAuthToken();
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

const toNumber = (value: unknown, fallback = 0): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const normalizeAsset = (asset: Asset): Asset => ({
  ...asset,
  unit_price: toNumber(asset.unit_price),
  quantity: toNumber(asset.quantity, 1),
  total_value: toNumber(asset.total_value),
});

async function request<T>(
  path: string,
  options: RequestInit = {},
  timeout = 8000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...getAuthHeaders(),
    ...(options.headers ?? {}),
  };
  if (!isFormData) headers['Content-Type'] = 'application/json';
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers,
    });
    clearTimeout(timer);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json() as Promise<T>;
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

// ─── Health ───────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<boolean> {
  try {
    await request('/api/health', {}, 3000);
    return true;
  } catch {
    return false;
  }
}

type LoginResponse = {
  token: string;
  user: User;
};

export const authApi = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<{ user: User }>('/api/auth/me'),
};

// ─── Assets ───────────────────────────────────────────────────────────────────

export const assetsApi = {
  getAll: async () => {
    const rows = await request<Asset[]>('/api/assets');
    return rows.map(normalizeAsset);
  },
  create: (data: Omit<Asset, 'id' | 'total_value'>) =>
    request<Asset>('/api/assets', { method: 'POST', body: JSON.stringify(data) }).then(normalizeAsset),
  update: (id: number, data: Partial<Asset>) =>
    request<Asset>(`/api/assets/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(normalizeAsset),
  delete: (id: number) =>
    request<{ success: boolean }>(`/api/assets/${id}`, { method: 'DELETE' }),
};

// ─── Vulnerabilities ──────────────────────────────────────────────────────────

export const vulnerabilitiesApi = {
  getAll: () => request<Vulnerability[]>('/api/vulnerabilities'),
  create: (data: Omit<Vulnerability, 'id'>) =>
    request<Vulnerability>('/api/vulnerabilities', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Vulnerability>) =>
    request<Vulnerability>(`/api/vulnerabilities/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<{ success: boolean }>(`/api/vulnerabilities/${id}`, { method: 'DELETE' }),
};

// ─── Threats ──────────────────────────────────────────────────────────────────

export const threatsApi = {
  getAll: () => request<Threat[]>('/api/threats'),
  create: (data: Omit<Threat, 'id'>) =>
    request<Threat>('/api/threats', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Threat>) =>
    request<Threat>(`/api/threats/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<{ success: boolean }>(`/api/threats/${id}`, { method: 'DELETE' }),
};

// ─── Controls ─────────────────────────────────────────────────────────────────

export const controlsApi = {
  getAll: () => request<Control[]>('/api/controls'),
  create: (data: Omit<Control, 'id'>) =>
    request<Control>('/api/controls', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Control>) =>
    request<Control>(`/api/controls/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<{ success: boolean }>(`/api/controls/${id}`, { method: 'DELETE' }),
};

// ─── Mappings ─────────────────────────────────────────────────────────────────

export const mappingsApi = {
  // Asset-Vulnerability
  getAssetVulnerabilities: () =>
    request<AssetVulnerability[]>('/api/mappings/asset-vulnerabilities'),
  addAssetVulnerability: (data: AssetVulnerability) =>
    request<AssetVulnerability>('/api/mappings/asset-vulnerabilities', {
      method: 'POST', body: JSON.stringify(data),
    }),
  removeAssetVulnerability: (assetId: number, vulnId: number) =>
    request<{ success: boolean }>(`/api/mappings/asset-vulnerabilities/${assetId}/${vulnId}`, {
      method: 'DELETE',
    }),

  // Vulnerability-Threat
  getVulnerabilityThreats: () =>
    request<VulnerabilityThreat[]>('/api/mappings/vulnerability-threats'),
  addVulnerabilityThreat: (data: VulnerabilityThreat) =>
    request<VulnerabilityThreat>('/api/mappings/vulnerability-threats', {
      method: 'POST', body: JSON.stringify(data),
    }),
  removeVulnerabilityThreat: (vulnId: number, threatId: number) =>
    request<{ success: boolean }>(`/api/mappings/vulnerability-threats/${vulnId}/${threatId}`, {
      method: 'DELETE',
    }),

  // Threat-Control
  getThreatControls: () =>
    request<ThreatControl[]>('/api/mappings/threat-controls'),
  addThreatControl: (data: ThreatControl) =>
    request<ThreatControl>('/api/mappings/threat-controls', {
      method: 'POST', body: JSON.stringify(data),
    }),
  removeThreatControl: (threatId: number, controlId: number) =>
    request<{ success: boolean }>(`/api/mappings/threat-controls/${threatId}/${controlId}`, {
      method: 'DELETE',
    }),
};

// ─── Maintenance ──────────────────────────────────────────────────────────────

export const maintenanceApi = {
  getAll: () => request<MaintenanceSchedule[]>('/api/maintenance'),
  create: (data: Omit<MaintenanceSchedule, 'id'>) =>
    request<MaintenanceSchedule>('/api/maintenance', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<MaintenanceSchedule>) =>
    request<MaintenanceSchedule>(`/api/maintenance/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateStatus: (id: number, status: MaintenanceSchedule['status']) =>
    request<MaintenanceSchedule>(`/api/maintenance/${id}/status`, {
      method: 'PATCH', body: JSON.stringify({ status }),
    }),
  delete: (id: number) =>
    request<{ success: boolean }>(`/api/maintenance/${id}`, { method: 'DELETE' }),
  getEvidence: (scheduleId: number) =>
    request<MaintenanceEvidence[]>(`/api/maintenance/${scheduleId}/evidence`),
  uploadEvidence: (scheduleId: number, files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    return request<MaintenanceEvidence[]>(`/api/maintenance/${scheduleId}/evidence`, { method: 'POST', body: fd }, 120000);
  },
  deleteEvidence: (scheduleId: number, evidenceId: number) =>
    request<{ success: boolean }>(`/api/maintenance/${scheduleId}/evidence/${evidenceId}`, {
      method: 'DELETE',
    }),
};

// ─── Users (admin: daftar teknisi untuk penugasan) ────────────────────────────

export const usersApi = {
  getTechnicians: () => request<TechnicianOption[]>('/api/users/technicians'),
};

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export const auditApi = {
  getAll: (limit = 200) => request<AuditLog[]>(`/api/audit-logs?limit=${limit}`),
  add: (_user: string, action: string) =>
    request<AuditLog>('/api/audit-logs', { method: 'POST', body: JSON.stringify({ action }) }),
};
