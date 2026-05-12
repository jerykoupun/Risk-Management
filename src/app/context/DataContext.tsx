/**
 * DataContext — Mode Hybrid (v2 — diperbaiki)
 * ────────────────────────────────────────
 * ● Backend aktif  → SEMUA data baca/tulis ke MySQL via REST API
 *                    localStorage TIDAK digunakan (menghindari stale data)
 * ● Backend mati   → cadangan ke localStorage dengan data awal dari mockData
 *
 * Perbaikan dari v1:
 *  1. API mode TIDAK lagi menulis ke localStorage (mencegah snapshot basi)
 *  2. Keadaan `isLoadingData` — UI menunggu data API sebelum ditampilkan
 *  3. `resetAllData()` memanggil POST /api/reset saat mode API
 *  4. Pemisahan jelas antara `apiState` dan `localState`
 */
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import {
  Asset,
  Vulnerability,
  Threat,
  Control,
  AssetVulnerability,
  VulnerabilityThreat,
  ThreatControl,
  MaintenanceSchedule,
  AuditLog,
} from '../types';
import {
  initialAssets,
  initialVulnerabilities,
  initialThreats,
  initialControls,
  initialAssetVulnerabilities,
  initialVulnerabilityThreats,
  initialThreatControls,
  initialMaintenanceSchedules,
} from '../data/mockData';
import {
  checkHealth,
  assetsApi,
  vulnerabilitiesApi,
  threatsApi,
  controlsApi,
  mappingsApi,
  maintenanceApi,
  auditApi,
  API_BASE,
  getAuthHeaders,
} from '../services/api';
import { useAuth } from './AuthContext';

// ─── Fungsi bantu localStorage (dipakai HANYA saat offline) ──────────────────

const LS_VERSION = 'siladen_v1';
const lsKey = (name: string) => `${LS_VERSION}_${name}`;

function lsLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(lsKey(key));
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch { return fallback; }
}

function lsSave<T>(key: string, value: T): void {
  try { localStorage.setItem(lsKey(key), JSON.stringify(value)); } catch { /* abaikan */ }
}

// Hook khusus offline — menulis ke localStorage setiap perubahan
function useLocalState<T>(key: string, defaultValue: T) {
  const [state, setStateRaw] = useState<T>(() => lsLoad(key, defaultValue));
  const setState = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStateRaw((prev) => {
        const next = typeof value === 'function' ? (value as (p: T) => T)(prev) : value;
        lsSave(key, next);
        return next;
      });
    },
    [key]
  );
  return [state, setState] as const;
}

// ─── Tipe Konteks ─────────────────────────────────────────────────────────────

export type ConnectionMode = 'loading' | 'api' | 'offline';

interface DataContextType {
  connectionMode: ConnectionMode;
  isLoadingData: boolean;   // true saat pengambilan awal dari API belum selesai

  assets: Asset[];
  vulnerabilities: Vulnerability[];
  threats: Threat[];
  controls: Control[];
  assetVulnerabilities: AssetVulnerability[];
  vulnerabilityThreats: VulnerabilityThreat[];
  threatControls: ThreatControl[];
  maintenanceSchedules: MaintenanceSchedule[];
  auditLogs: AuditLog[];

  addAsset: (asset: Omit<Asset, 'id' | 'total_value'>) => Promise<void>;
  updateAsset: (id: number, asset: Partial<Asset>) => Promise<void>;
  deleteAsset: (id: number) => Promise<void>;

  addVulnerability: (vulnerability: Omit<Vulnerability, 'id'>) => Promise<void>;
  updateVulnerability: (id: number, vulnerability: Partial<Vulnerability>) => Promise<void>;
  deleteVulnerability: (id: number) => Promise<void>;

  addThreat: (threat: Omit<Threat, 'id'>) => Promise<void>;
  updateThreat: (id: number, threat: Partial<Threat>) => Promise<void>;
  deleteThreat: (id: number) => Promise<void>;

  addControl: (control: Omit<Control, 'id'>) => Promise<void>;
  updateControl: (id: number, control: Partial<Control>) => Promise<void>;
  deleteControl: (id: number) => Promise<void>;

  addAssetVulnerability: (mapping: AssetVulnerability) => Promise<void>;
  removeAssetVulnerability: (assetId: number, vulnId: number) => Promise<void>;
  updateAssetVulnerabilityScale: (assetId: number, vulnId: number, scale: number) => Promise<void>;

  addVulnerabilityThreat: (mapping: VulnerabilityThreat) => Promise<void>;
  removeVulnerabilityThreat: (vulnId: number, threatId: number) => Promise<void>;
  updateVulnerabilityThreatScale: (vulnId: number, threatId: number, scale: number) => Promise<void>;

  addThreatControl: (mapping: ThreatControl) => Promise<void>;
  removeThreatControl: (threatId: number, controlId: number) => Promise<void>;
  updateThreatControlScale: (threatId: number, controlId: number, scale: number) => Promise<void>;

  addMaintenanceSchedule: (schedule: Omit<MaintenanceSchedule, 'id'>) => Promise<void>;
  updateMaintenanceSchedule: (id: number, updates: Partial<MaintenanceSchedule>) => Promise<void>;
  deleteMaintenanceSchedule: (id: number) => Promise<void>;
  updateMaintenanceStatus: (id: number, status: MaintenanceSchedule['status']) => Promise<void>;

  addAuditLog: (user: string, action: string) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

// ─── Penyedia ─────────────────────────────────────────────────────────────────

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('loading');
  const [isLoadingData, setIsLoadingData] = useState(true);

  // ── Keadaan — digunakan untuk KEDUA mode (API dan offline) ────────────────
  // Di mode API: hanya in-memory (tidak sinkron ke localStorage)
  // Di mode offline: sinkron ke localStorage via useLocalState
  const [assets, setAssets]                             = useLocalState<Asset[]>('assets', initialAssets);
  const [vulnerabilities, setVulnerabilities]           = useLocalState<Vulnerability[]>('vulnerabilities', initialVulnerabilities);
  const [threats, setThreats]                           = useLocalState<Threat[]>('threats', initialThreats);
  const [controls, setControls]                         = useLocalState<Control[]>('controls', initialControls);
  const [assetVulnerabilities, setAssetVulnerabilities] = useLocalState<AssetVulnerability[]>('assetVulnerabilities', initialAssetVulnerabilities);
  const [vulnerabilityThreats, setVulnerabilityThreats] = useLocalState<VulnerabilityThreat[]>('vulnerabilityThreats', initialVulnerabilityThreats);
  const [threatControls, setThreatControls]             = useLocalState<ThreatControl[]>('threatControls', initialThreatControls);
  const [maintenanceSchedules, setMaintenanceSchedules] = useLocalState<MaintenanceSchedule[]>('maintenanceSchedules', initialMaintenanceSchedules);
  const [auditLogs, setAuditLogs]                       = useLocalState<AuditLog[]>('auditLogs', []);

  // ── Pengatur mode API (TIDAK menyentuh localStorage) ─────────────────────
  // Pengatur dioverride dengan versi yang tidak sinkron ke LS saat mode API
  const [apiMode, setApiMode] = useState(false);

  // Pembungkus: jika apiMode aktif, lewati sinkronisasi localStorage dengan setState biasa
  const [_assets, _setAssets]                             = useState<Asset[]>([]);
  const [_vulns, _setVulns]                               = useState<Vulnerability[]>([]);
  const [_threats, _setThreats]                           = useState<Threat[]>([]);
  const [_controls, _setControls]                         = useState<Control[]>([]);
  const [_av, _setAv]                                     = useState<AssetVulnerability[]>([]);
  const [_vt, _setVt]                                     = useState<VulnerabilityThreat[]>([]);
  const [_tc, _setTc]                                     = useState<ThreatControl[]>([]);
  const [_ms, _setMs]                                     = useState<MaintenanceSchedule[]>([]);
  const [_al, _setAl]                                     = useState<AuditLog[]>([]);

  // Pengambil data terhitung — ambil dari sumber yang benar
  const A   = apiMode ? _assets    : assets;
  const V   = apiMode ? _vulns     : vulnerabilities;
  const T   = apiMode ? _threats   : threats;
  const C   = apiMode ? _controls  : controls;
  const AV  = apiMode ? _av        : assetVulnerabilities;
  const VT  = apiMode ? _vt        : vulnerabilityThreats;
  const TC  = apiMode ? _tc        : threatControls;
  const MS  = apiMode ? _ms        : maintenanceSchedules;
  const AL  = apiMode ? _al        : auditLogs;

  // Pengatur terpadu
  const setA  = apiMode ? _setAssets : setAssets;
  const setV  = apiMode ? _setVulns  : setVulnerabilities;
  const setTh = apiMode ? _setThreats : setThreats;
  const setCt = apiMode ? _setControls : setControls;
  const setAV = apiMode ? _setAv     : setAssetVulnerabilities;
  const setVT = apiMode ? _setVt     : setVulnerabilityThreats;
  const setTC = apiMode ? _setTc     : setThreatControls;
  const setMS = apiMode ? _setMs     : setMaintenanceSchedules;
  const setAL = apiMode ? _setAl     : setAuditLogs;

  // ── Saat auth berubah: deteksi backend & muat data ────────────────────────
  useEffect(() => {
    (async () => {
      if (!user) {
        setApiMode(false);
        setConnectionMode('loading');
        setIsLoadingData(false);
        return;
      }

      setIsLoadingData(true);
      const alive = await checkHealth();

      if (alive) {
        setApiMode(true);
        setConnectionMode('api');
        try {
          const [a, v, t, c, av, vt, tc, m, al] = await Promise.all([
            assetsApi.getAll(),
            vulnerabilitiesApi.getAll(),
            threatsApi.getAll(),
            controlsApi.getAll(),
            mappingsApi.getAssetVulnerabilities(),
            mappingsApi.getVulnerabilityThreats(),
            mappingsApi.getThreatControls(),
            maintenanceApi.getAll(),
            auditApi.getAll(),
          ]);
          // Tulis ke keadaan API (TIDAK ke localStorage)
          _setAssets(a);
          _setVulns(v);
          _setThreats(t);
          _setControls(c);
          _setAv(av);
          _setVt(vt);
          _setTc(tc);
          _setMs(m);
          _setAl(al);
        } catch (err) {
          console.error('[DataContext] Failed to load data from API:', err);
        }
      } else {
        setApiMode(false);
        setConnectionMode('offline');
        // Mode offline: sudah memakai localStorage via useLocalState
      }

      setIsLoadingData(false);
    })();
  }, [user]);

  // ── Fungsi Bantu ──────────────────────────────────────────────────────────
  const nextId = (arr: { id: number }[]) => Math.max(0, ...arr.map((x) => x.id)) + 1;

  // ── CRUD Aset ─────────────────────────────────────────────────────────────
  const addAsset = async (data: Omit<Asset, 'id' | 'total_value'>) => {
    if (apiMode) {
      const created = await assetsApi.create(data);
      setA((prev) => [...prev, created]);
    } else {
      const newAsset: Asset = { ...data, id: nextId(A), total_value: data.unit_price * data.quantity };
      setA((prev) => [...prev, newAsset]);
    }
  };

  const updateAsset = async (id: number, updates: Partial<Asset>) => {
    if (apiMode) {
      const updated = await assetsApi.update(id, updates);
      setA((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } else {
      setA((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          const u = { ...a, ...updates };
          u.total_value = u.unit_price * u.quantity;
          return u;
        })
      );
    }
  };

  const deleteAsset = async (id: number) => {
    if (apiMode) await assetsApi.delete(id);
    setA((prev) => prev.filter((a) => a.id !== id));
    setAV((prev) => prev.filter((av) => av.asset_id !== id));
  };

  // ── CRUD Kerentanan ───────────────────────────────────────────────────────
  const addVulnerability = async (data: Omit<Vulnerability, 'id'>) => {
    if (apiMode) {
      const created = await vulnerabilitiesApi.create(data);
      setV((prev) => [...prev, created]);
    } else {
      setV((prev) => [...prev, { ...data, id: nextId(V) }]);
    }
  };

  const updateVulnerability = async (id: number, updates: Partial<Vulnerability>) => {
    if (apiMode) {
      const updated = await vulnerabilitiesApi.update(id, updates);
      setV((prev) => prev.map((v) => (v.id === id ? updated : v)));
    } else {
      setV((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));
    }
  };

  const deleteVulnerability = async (id: number) => {
    if (apiMode) await vulnerabilitiesApi.delete(id);
    setV((prev) => prev.filter((v) => v.id !== id));
    setAV((prev) => prev.filter((av) => av.vulnerability_id !== id));
    setVT((prev) => prev.filter((vt) => vt.vulnerability_id !== id));
  };

  // ── CRUD Ancaman ──────────────────────────────────────────────────────────
  const addThreat = async (data: Omit<Threat, 'id'>) => {
    if (apiMode) {
      const created = await threatsApi.create(data);
      setTh((prev) => [...prev, created]);
    } else {
      setTh((prev) => [...prev, { ...data, id: nextId(T) }]);
    }
  };

  const updateThreat = async (id: number, updates: Partial<Threat>) => {
    if (apiMode) {
      const updated = await threatsApi.update(id, updates);
      setTh((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } else {
      setTh((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    }
  };

  const deleteThreat = async (id: number) => {
    if (apiMode) await threatsApi.delete(id);
    setTh((prev) => prev.filter((t) => t.id !== id));
    setVT((prev) => prev.filter((vt) => vt.threat_id !== id));
    setTC((prev) => prev.filter((tc) => tc.threat_id !== id));
  };

  // ── CRUD Kontrol ──────────────────────────────────────────────────────────
  const addControl = async (data: Omit<Control, 'id'>) => {
    if (apiMode) {
      const created = await controlsApi.create(data);
      setCt((prev) => [...prev, created]);
    } else {
      setCt((prev) => [...prev, { ...data, id: nextId(C) }]);
    }
  };

  const updateControl = async (id: number, updates: Partial<Control>) => {
    if (apiMode) {
      const updated = await controlsApi.update(id, updates);
      setCt((prev) => prev.map((c) => (c.id === id ? updated : c)));
    } else {
      setCt((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    }
  };

  const deleteControl = async (id: number) => {
    if (apiMode) await controlsApi.delete(id);
    setCt((prev) => prev.filter((c) => c.id !== id));
    setTC((prev) => prev.filter((tc) => tc.control_id !== id));
  };

  // ── Pemetaan ──────────────────────────────────────────────────────────────

  // Aset-Kerentanan
  const addAssetVulnerability = async (mapping: AssetVulnerability) => {
    if (apiMode) await mappingsApi.addAssetVulnerability(mapping);
    setAV((prev) => {
      const exists = prev.some(
        (av) => av.asset_id === mapping.asset_id && av.vulnerability_id === mapping.vulnerability_id
      );
      if (!exists) return [...prev, mapping];
      return prev.map((av) =>
        av.asset_id === mapping.asset_id && av.vulnerability_id === mapping.vulnerability_id
          ? { ...av, impact_scale: mapping.impact_scale }
          : av
      );
    });
  };

  const removeAssetVulnerability = async (assetId: number, vulnId: number) => {
    if (apiMode) await mappingsApi.removeAssetVulnerability(assetId, vulnId);
    setAV((prev) => prev.filter((av) => !(av.asset_id === assetId && av.vulnerability_id === vulnId)));
  };

  const updateAssetVulnerabilityScale = async (assetId: number, vulnId: number, scale: number) => {
    if (apiMode) {
      await mappingsApi.addAssetVulnerability({ asset_id: assetId, vulnerability_id: vulnId, impact_scale: scale });
    }
    setAV((prev) =>
      prev.map((av) =>
        av.asset_id === assetId && av.vulnerability_id === vulnId
          ? { ...av, impact_scale: scale }
          : av
      )
    );
  };

  // Kerentanan-Ancaman
  const addVulnerabilityThreat = async (mapping: VulnerabilityThreat) => {
    if (apiMode) await mappingsApi.addVulnerabilityThreat(mapping);
    setVT((prev) => {
      const exists = prev.some(
        (vt) => vt.vulnerability_id === mapping.vulnerability_id && vt.threat_id === mapping.threat_id
      );
      if (!exists) return [...prev, mapping];
      return prev.map((vt) =>
        vt.vulnerability_id === mapping.vulnerability_id && vt.threat_id === mapping.threat_id
          ? { ...vt, likelihood_scale: mapping.likelihood_scale }
          : vt
      );
    });
  };

  const removeVulnerabilityThreat = async (vulnId: number, threatId: number) => {
    if (apiMode) await mappingsApi.removeVulnerabilityThreat(vulnId, threatId);
    setVT((prev) => prev.filter((vt) => !(vt.vulnerability_id === vulnId && vt.threat_id === threatId)));
  };

  const updateVulnerabilityThreatScale = async (vulnId: number, threatId: number, scale: number) => {
    if (apiMode) {
      await mappingsApi.addVulnerabilityThreat({ vulnerability_id: vulnId, threat_id: threatId, likelihood_scale: scale });
    }
    setVT((prev) =>
      prev.map((vt) =>
        vt.vulnerability_id === vulnId && vt.threat_id === threatId
          ? { ...vt, likelihood_scale: scale }
          : vt
      )
    );
  };

  // Ancaman-Kontrol
  const addThreatControl = async (mapping: ThreatControl) => {
    if (apiMode) await mappingsApi.addThreatControl(mapping);
    setTC((prev) => {
      const exists = prev.some(
        (tc) => tc.threat_id === mapping.threat_id && tc.control_id === mapping.control_id
      );
      if (!exists) return [...prev, mapping];
      return prev.map((tc) =>
        tc.threat_id === mapping.threat_id && tc.control_id === mapping.control_id
          ? { ...tc, mitigation_scale: mapping.mitigation_scale }
          : tc
      );
    });
  };

  const removeThreatControl = async (threatId: number, controlId: number) => {
    if (apiMode) await mappingsApi.removeThreatControl(threatId, controlId);
    setTC((prev) => prev.filter((tc) => !(tc.threat_id === threatId && tc.control_id === controlId)));
  };

  const updateThreatControlScale = async (threatId: number, controlId: number, scale: number) => {
    if (apiMode) {
      await mappingsApi.addThreatControl({ threat_id: threatId, control_id: controlId, mitigation_scale: scale });
    }
    setTC((prev) =>
      prev.map((tc) =>
        tc.threat_id === threatId && tc.control_id === controlId
          ? { ...tc, mitigation_scale: scale }
          : tc
      )
    );
  };

  // ── Pemeliharaan ──────────────────────────────────────────────────────────
  const addMaintenanceSchedule = async (data: Omit<MaintenanceSchedule, 'id'>) => {
    if (apiMode) {
      const created = await maintenanceApi.create(data);
      setMS((prev) => [...prev, created]);
    } else {
      setMS((prev) => [...prev, { ...data, id: nextId(MS) }]);
    }
  };

  const updateMaintenanceSchedule = async (id: number, updates: Partial<MaintenanceSchedule>) => {
    if (apiMode) {
      const updated = await maintenanceApi.update(id, updates);
      setMS((prev) => prev.map((ms) => (ms.id === id ? updated : ms)));
    } else {
      setMS((prev) => prev.map((ms) => (ms.id === id ? { ...ms, ...updates } : ms)));
    }
  };

  const deleteMaintenanceSchedule = async (id: number) => {
    if (apiMode) await maintenanceApi.delete(id);
    setMS((prev) => prev.filter((ms) => ms.id !== id));
  };

  const updateMaintenanceStatus = async (id: number, status: MaintenanceSchedule['status']) => {
    if (apiMode) {
      const updated = await maintenanceApi.updateStatus(id, status);
      setMS((prev) => prev.map((ms) => (ms.id === id ? updated : ms)));
    } else {
      setMS((prev) => prev.map((ms) => (ms.id === id ? { ...ms, status } : ms)));
    }
  };

  // ── Audit ─────────────────────────────────────────────────────────────────
  const addAuditLog = async (user: string, action: string) => {
    if (apiMode) {
      const log = await auditApi.add(user, action);
      setAL((prev) => [log, ...prev].slice(0, 200));
    } else {
      const newLog: AuditLog = {
        id: (AL[0]?.id ?? 0) + 1,
        user, action,
        timestamp: new Date().toISOString(),
      };
      setAL((prev) => [newLog, ...prev].slice(0, 200));
    }
  };

  // ── Reset ─────────────────────────────────────────────────────────────────
  const resetAllData = async () => {
    if (apiMode) {
      // Panggil endpoint reset di backend yang mengosongkan semua tabel & memasukkan ulang seed
      try {
        const res = await fetch(`${API_BASE}/api/reset`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: res.statusText }));
          throw new Error(err.error || `HTTP ${res.status}`);
        }
        // Ambil ulang semua data dari MySQL setelah reset
        const [a, v, t, c, av, vt, tc, m, al] = await Promise.all([
          assetsApi.getAll(),
          vulnerabilitiesApi.getAll(),
          threatsApi.getAll(),
          controlsApi.getAll(),
          mappingsApi.getAssetVulnerabilities(),
          mappingsApi.getVulnerabilityThreats(),
          mappingsApi.getThreatControls(),
          maintenanceApi.getAll(),
          auditApi.getAll(),
        ]);
        _setAssets(a); _setVulns(v); _setThreats(t); _setControls(c);
        _setAv(av); _setVt(vt); _setTc(tc); _setMs(m); _setAl(al);
      } catch (err) {
        console.error('[DataContext] Reset API failed:', err);
      }
    } else {
      // Mode offline: reset localStorage ke data awal
      setAssets(initialAssets);
      setVulnerabilities(initialVulnerabilities);
      setThreats(initialThreats);
      setControls(initialControls);
      setAssetVulnerabilities(initialAssetVulnerabilities);
      setVulnerabilityThreats(initialVulnerabilityThreats);
      setThreatControls(initialThreatControls);
      setMaintenanceSchedules(initialMaintenanceSchedules);
      setAuditLogs([]);
    }
  };

  return (
    <DataContext.Provider
      value={{
        connectionMode,
        isLoadingData,
        assets: A,
        vulnerabilities: V,
        threats: T,
        controls: C,
        assetVulnerabilities: AV,
        vulnerabilityThreats: VT,
        threatControls: TC,
        maintenanceSchedules: MS,
        auditLogs: AL,
        addAsset, updateAsset, deleteAsset,
        addVulnerability, updateVulnerability, deleteVulnerability,
        addThreat, updateThreat, deleteThreat,
        addControl, updateControl, deleteControl,
        addAssetVulnerability, removeAssetVulnerability, updateAssetVulnerabilityScale,
        addVulnerabilityThreat, removeVulnerabilityThreat, updateVulnerabilityThreatScale,
        addThreatControl, removeThreatControl, updateThreatControlScale,
        addMaintenanceSchedule, updateMaintenanceSchedule,
        deleteMaintenanceSchedule, updateMaintenanceStatus,
        addAuditLog, resetAllData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within DataProvider');
  return context;
};
