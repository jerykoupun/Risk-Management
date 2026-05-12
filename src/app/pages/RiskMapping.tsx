import React, { useState, useMemo, useCallback } from 'react';
import { useData } from '../context/DataContext';
import { Download, RefreshCw, Info, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import * as XLSX from 'xlsx';

// ─── Tipe & Fungsi Bantu ──────────────────────────────────────────────────────

type WeightMap = Record<string, number>;
const mk = (a: number, b: number) => `${a}|${b}`;
const cycle = (v: number) => (v + 1) % 4;       // 0→1→2→3→0
const toJuta = (v: number) => v / 1_000_000;
const fmtJ = (v: number) =>
  v.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const SCALE_LABEL: Record<number, string> = {
  0: 'Not Relevant',
  1: 'Low',
  2: 'Medium',
  3: 'High',
};

const CELL_CLS: Record<number, string> = {
  0: 'bg-gray-50  text-gray-400  hover:bg-gray-100',
  1: 'bg-green-100 text-green-800 hover:bg-green-200',
  2: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200',
  3: 'bg-red-100  text-red-800   hover:bg-red-200',
};

const BTN_CLS: Record<number, string> = {
  0: 'border-gray-300  bg-gray-100  text-gray-500',
  1: 'border-green-400  bg-green-100  text-green-800',
  2: 'border-yellow-400 bg-yellow-100 text-yellow-800',
  3: 'border-red-400    bg-red-100    text-red-800',
};

// ─── Pemilih Bobot (tombol 0/1/2/3) ──────────────────────────────────────────

const WeightSelector: React.FC<{
  value: number;
  onChange: (v: number) => void;
}> = ({ value, onChange }) => (
  <div className="flex gap-0.5">
    {([0, 1, 2, 3] as const).map((v) => (
      <button
        key={v}
        onClick={() => onChange(v)}
        title={SCALE_LABEL[v]}
        className={`w-7 h-7 text-xs font-mono rounded border-2 transition-all
          ${value === v ? BTN_CLS[v] + ' border-2 ring-1 ring-offset-0 ring-gray-400' : 'bg-white border-gray-200 text-gray-400 hover:border-gray-400'}`}
      >
        {v}
      </button>
    ))}
  </div>
);

// ─── Sel Matriks ──────────────────────────────────────────────────────────────

const MCell: React.FC<{ value: number; onClick: () => void }> = ({ value, onClick }) => (
  <td
    onClick={onClick}
    title={`${value} – ${SCALE_LABEL[value]} (klik untuk ganti)`}
    className={`border border-gray-200 text-center font-mono text-xs select-none
      min-w-[36px] w-[36px] h-8 cursor-pointer transition-all ${CELL_CLS[value]}`}
  >
    {value}
  </td>
);

// ─── Sel Agregat ──────────────────────────────────────────────────────────────

const AggCell: React.FC<{ value: number; unit?: string }> = ({ value, unit = 'juta' }) => (
  <td className="border border-blue-300 bg-blue-50 text-center font-mono text-xs font-bold text-blue-800 min-w-[88px] h-8 px-1 whitespace-nowrap">
    {fmtJ(value)} {unit}
  </td>
);

// ─── Legenda ──────────────────────────────────────────────────────────────────

const Legend: React.FC = () => (
  <div className="flex flex-wrap gap-2 items-center mb-3">
    <span className="text-xs text-gray-500">Bobot:</span>
    {[0, 1, 2, 3].map((v) => (
      <span key={v} className={`text-xs px-2 py-0.5 rounded border border-gray-200 ${CELL_CLS[v]}`}>
        {v} = {SCALE_LABEL[v]}
      </span>
    ))}
    <span className="text-xs text-gray-400 ml-2 italic">Klik sel untuk ganti nilai</span>
  </div>
);

// ─── Pembungkus yang bisa dibuka-tutup ────────────────────────────────────────

const Collapsible: React.FC<{ title: string; badge?: string; color?: string; children: React.ReactNode }> = ({
  title, badge, color = 'blue', children,
}) => {
  const [open, setOpen] = useState(false);
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-600', orange: 'bg-orange-600', green: 'bg-green-600',
  };
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-4">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${colorMap[color]}`} />
          <span className="font-semibold text-gray-800 text-sm">{title}</span>
          {badge && (
            <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{badge}</span>
          )}
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
};

// ─── Panel Pemetaan ───────────────────────────────────────────────────────────
// Langkah 1: Aset → Kerentanan

const MappingAssetVuln: React.FC<{
  weights: WeightMap;
  setWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  assets: ReturnType<typeof useData>['assets'];
  vulnerabilities: ReturnType<typeof useData>['vulnerabilities'];
}> = ({ weights, setWeights, assets, vulnerabilities }) => {
  const [selAsset, setSelAsset] = useState<string>('');

  const assetId = selAsset ? Number(selAsset) : null;
  const asset = assets.find((a) => a.id === assetId);

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
        <strong>Cara kerja:</strong> Pilih sebuah aset, lalu tentukan bobot hubungan (0–3) untuk setiap kerentanan
        yang mungkin mempengaruhi aset tersebut. Bobot ini akan digunakan dalam perhitungan matriks.
      </div>

      <div className="max-w-sm">
        <label className="block text-xs font-semibold text-gray-600 mb-1">Pilih Aset</label>
        <Select value={selAsset} onValueChange={setSelAsset}>
          <SelectTrigger><SelectValue placeholder="— pilih aset —" /></SelectTrigger>
          <SelectContent>
            {assets.map((a) => (
              <SelectItem key={a.id} value={String(a.id)}>
                {a.name} ({fmtJ(toJuta(a.total_value))} juta)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {asset && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-blue-600 text-white px-4 py-2 text-sm font-semibold">
            {asset.name} — Nilai: {fmtJ(toJuta(asset.total_value))} juta IDR
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-600">
                <th className="px-4 py-2 text-left">Kerentanan (Vulnerability)</th>
                <th className="px-4 py-2 text-left">Deskripsi</th>
                <th className="px-4 py-2 text-center">Bobot Hubungan</th>
                <th className="px-4 py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {vulnerabilities.map((vuln, i) => {
                const k = mk(vuln.id, asset.id);
                const w = weights[k] ?? 0;
                return (
                  <tr key={vuln.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-2 font-medium text-gray-800">{vuln.name}</td>
                    <td className="px-4 py-2 text-gray-500 text-xs max-w-[200px] truncate">{vuln.description}</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-center">
                        <WeightSelector
                          value={w}
                          onChange={(v) => setWeights((prev) => ({ ...prev, [k]: v }))}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-2 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${CELL_CLS[w]}`}>
                        {SCALE_LABEL[w]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Tabel ringkasan: semua mapping bernilai bukan nol */}
      <div>
        <p className="text-xs font-semibold text-gray-600 mb-2">Semua Mapping Aktif (bobot &gt; 0)</p>
        <div className="max-h-48 overflow-auto border border-gray-200 rounded-lg">
          <table className="w-full text-xs">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-3 py-1.5 text-left">Kerentanan</th>
                <th className="px-3 py-1.5 text-left">Aset</th>
                <th className="px-3 py-1.5 text-left">Nilai Aset (juta)</th>
                <th className="px-3 py-1.5 text-center">Bobot</th>
                <th className="px-3 py-1.5 text-right">Kontribusi (juta)</th>
              </tr>
            </thead>
            <tbody>
              {vulnerabilities.flatMap((vuln) =>
                assets
                  .filter((a) => (weights[mk(vuln.id, a.id)] ?? 0) > 0)
                  .map((a) => {
                    const w = weights[mk(vuln.id, a.id)] ?? 0;
                    const contrib = toJuta(a.total_value) * w;
                    return (
                      <tr key={`${vuln.id}-${a.id}`} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-1.5">{vuln.name}</td>
                        <td className="px-3 py-1.5">{a.name}</td>
                        <td className="px-3 py-1.5 font-mono">{fmtJ(toJuta(a.total_value))}</td>
                        <td className="px-3 py-1.5 text-center">
                          <span className={`px-1.5 rounded font-mono ${CELL_CLS[w]}`}>{w}</span>
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-blue-700">{fmtJ(contrib)}</td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
          {vulnerabilities.every((vuln) => assets.every((a) => (weights[mk(vuln.id, a.id)] ?? 0) === 0)) && (
            <p className="text-center text-gray-400 text-xs py-3">Belum ada mapping yang aktif.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Panel Pemetaan Langkah 2: Kerentanan → Ancaman ──────────────────────────

const MappingVulnThreat: React.FC<{
  weights: WeightMap;
  setWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  m1Agg: Record<number, number>;
  vulnerabilities: ReturnType<typeof useData>['vulnerabilities'];
  threats: ReturnType<typeof useData>['threats'];
}> = ({ weights, setWeights, m1Agg, vulnerabilities, threats }) => {
  const [selVuln, setSelVuln] = useState<string>('');
  const vulnId = selVuln ? Number(selVuln) : null;
  const vuln = vulnerabilities.find((v) => v.id === vulnId);

  return (
    <div className="space-y-4">
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm text-orange-800">
        <strong>Cara kerja:</strong> Pilih sebuah kerentanan, lalu tentukan bobot hubungan (0–3) untuk setiap
        ancaman yang dapat diakibatkan oleh kerentanan tersebut.
      </div>

      <div className="max-w-sm">
        <label className="block text-xs font-semibold text-gray-600 mb-1">Pilih Kerentanan</label>
        <Select value={selVuln} onValueChange={setSelVuln}>
          <SelectTrigger><SelectValue placeholder="— pilih kerentanan —" /></SelectTrigger>
          <SelectContent>
            {vulnerabilities.map((v) => (
              <SelectItem key={v.id} value={String(v.id)}>
                {v.name} (Impact: {fmtJ(m1Agg[v.id] ?? 0)} juta)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {vuln && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-orange-600 text-white px-4 py-2 text-sm font-semibold">
            {vuln.name} — Aggregate Impact: {fmtJ(m1Agg[vuln.id] ?? 0)} juta
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-600">
                <th className="px-4 py-2 text-left">Ancaman (Threat)</th>
                <th className="px-4 py-2 text-left">Deskripsi</th>
                <th className="px-4 py-2 text-center">Bobot Hubungan</th>
                <th className="px-4 py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {threats.map((threat, i) => {
                const k = mk(threat.id, vuln.id);
                const w = weights[k] ?? 0;
                return (
                  <tr key={threat.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-2 font-medium text-gray-800">{threat.name}</td>
                    <td className="px-4 py-2 text-gray-500 text-xs max-w-[200px] truncate">{threat.description}</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-center">
                        <WeightSelector
                          value={w}
                          onChange={(v) => setWeights((prev) => ({ ...prev, [k]: v }))}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-2 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${CELL_CLS[w]}`}>
                        {SCALE_LABEL[w]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Ringkasan mapping aktif */}
      <div>
        <p className="text-xs font-semibold text-gray-600 mb-2">Semua Mapping Aktif (bobot &gt; 0)</p>
        <div className="max-h-48 overflow-auto border border-gray-200 rounded-lg">
          <table className="w-full text-xs">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-3 py-1.5 text-left">Ancaman</th>
                <th className="px-3 py-1.5 text-left">Kerentanan</th>
                <th className="px-3 py-1.5 text-left">Impact (juta)</th>
                <th className="px-3 py-1.5 text-center">Bobot (T)</th>
                <th className="px-3 py-1.5 text-right">Kontribusi (juta)</th>
              </tr>
            </thead>
            <tbody>
              {threats.flatMap((threat) =>
                vulnerabilities
                  .filter((v) => (weights[mk(threat.id, v.id)] ?? 0) > 0)
                  .map((v) => {
                    const w = weights[mk(threat.id, v.id)] ?? 0;
                    const impact = m1Agg[v.id] ?? 0;
                    return (
                      <tr key={`${threat.id}-${v.id}`} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-1.5">{threat.name}</td>
                        <td className="px-3 py-1.5">{v.name}</td>
                        <td className="px-3 py-1.5 font-mono">{fmtJ(impact)}</td>
                        <td className="px-3 py-1.5 text-center">
                          <span className={`px-1.5 rounded font-mono ${CELL_CLS[w]}`}>{w}</span>
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-orange-700">
                          {fmtJ(impact * w)}
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
          {threats.every((t) => vulnerabilities.every((v) => (weights[mk(t.id, v.id)] ?? 0) === 0)) && (
            <p className="text-center text-gray-400 text-xs py-3">Belum ada mapping yang aktif.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Panel Pemetaan Langkah 3: Ancaman → Kontrol ─────────────────────────────

const MappingThreatControl: React.FC<{
  weights: WeightMap;
  setWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  m2Agg: Record<number, number>;
  threats: ReturnType<typeof useData>['threats'];
  controls: ReturnType<typeof useData>['controls'];
}> = ({ weights, setWeights, m2Agg, threats, controls }) => {
  const [selThreat, setSelThreat] = useState<string>('');
  const threatId = selThreat ? Number(selThreat) : null;
  const threat = threats.find((t) => t.id === threatId);

  return (
    <div className="space-y-4">
      <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
        <strong>Cara kerja:</strong> Pilih sebuah ancaman, lalu tentukan bobot mitigasi (0–3) untuk setiap kontrol
        yang dapat melindungi sistem dari ancaman tersebut.
      </div>

      <div className="max-w-sm">
        <label className="block text-xs font-semibold text-gray-600 mb-1">Pilih Ancaman</label>
        <Select value={selThreat} onValueChange={setSelThreat}>
          <SelectTrigger><SelectValue placeholder="— pilih ancaman —" /></SelectTrigger>
          <SelectContent>
            {threats.map((t) => (
              <SelectItem key={t.id} value={String(t.id)}>
                {t.name} (Importance: {fmtJ(m2Agg[t.id] ?? 0)} juta)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {threat && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-green-600 text-white px-4 py-2 text-sm font-semibold">
            {threat.name} — Threat Importance: {fmtJ(m2Agg[threat.id] ?? 0)} juta
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-600">
                <th className="px-4 py-2 text-left">Kontrol (Control)</th>
                <th className="px-4 py-2 text-left">Tipe</th>
                <th className="px-4 py-2 text-center">Bobot Mitigasi</th>
                <th className="px-4 py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {controls.map((ctrl, i) => {
                const k = mk(ctrl.id, threat.id);
                const w = weights[k] ?? 0;
                return (
                  <tr key={ctrl.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-2 font-medium text-gray-800">{ctrl.name}</td>
                    <td className="px-4 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${ctrl.type === 'Preventive' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                        {ctrl.type}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex justify-center">
                        <WeightSelector
                          value={w}
                          onChange={(v) => setWeights((prev) => ({ ...prev, [k]: v }))}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-2 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${CELL_CLS[w]}`}>
                        {SCALE_LABEL[w]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Ringkasan mapping aktif */}
      <div>
        <p className="text-xs font-semibold text-gray-600 mb-2">Semua Mapping Aktif (bobot &gt; 0)</p>
        <div className="max-h-48 overflow-auto border border-gray-200 rounded-lg">
          <table className="w-full text-xs">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-3 py-1.5 text-left">Kontrol</th>
                <th className="px-3 py-1.5 text-left">Ancaman</th>
                <th className="px-3 py-1.5 text-left">Threat Imp. (juta)</th>
                <th className="px-3 py-1.5 text-center">Bobot (C)</th>
                <th className="px-3 py-1.5 text-right">Kontribusi (juta)</th>
              </tr>
            </thead>
            <tbody>
              {controls.flatMap((ctrl) =>
                threats
                  .filter((t) => (weights[mk(ctrl.id, t.id)] ?? 0) > 0)
                  .map((t) => {
                    const w = weights[mk(ctrl.id, t.id)] ?? 0;
                    const ti = m2Agg[t.id] ?? 0;
                    return (
                      <tr key={`${ctrl.id}-${t.id}`} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-1.5">{ctrl.name}</td>
                        <td className="px-3 py-1.5">{t.name}</td>
                        <td className="px-3 py-1.5 font-mono">{fmtJ(ti)}</td>
                        <td className="px-3 py-1.5 text-center">
                          <span className={`px-1.5 rounded font-mono ${CELL_CLS[w]}`}>{w}</span>
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-green-700">
                          {fmtJ(ti * w)}
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
          {controls.every((c) => threats.every((t) => (weights[mk(c.id, t.id)] ?? 0) === 0)) && (
            <p className="text-center text-gray-400 text-xs py-3">Belum ada mapping yang aktif.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Grid Matriks 1 ───────────────────────────────────────────────────────────

const Matrix1Grid: React.FC<{
  weights: WeightMap;
  setWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  m1Agg: Record<number, number>;
  assets: ReturnType<typeof useData>['assets'];
  vulnerabilities: ReturnType<typeof useData>['vulnerabilities'];
}> = ({ weights, setWeights, m1Agg, assets, vulnerabilities }) => {
  const toggle = useCallback(
    (vulnId: number, assetId: number) => {
      const k = mk(vulnId, assetId);
      setWeights((p) => ({ ...p, [k]: cycle(p[k] ?? 0) }));
    },
    [setWeights]
  );

  const maxAgg = Math.max(0, ...Object.values(m1Agg));

  return (
    <div>
      <div className="mb-3 bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-blue-600" />
          <div>
            <strong>Rumus Matriks 1:</strong> Aggregate (Impact) = Σ (A × V)<br />
            A = Nilai Aset dalam juta IDR &nbsp;|&nbsp; V = Bobot Hubungan (0–3)<br />
            <span className="text-xs">Contoh baris: (105 juta × 2) + (500 juta × 1) + ... = Impact dalam juta IDR</span>
          </div>
        </div>
      </div>
      <Legend />
      <div className="overflow-auto rounded-lg border border-gray-300 shadow-sm">
        <table className="border-collapse text-xs" style={{ minWidth: 'max-content' }}>
          <thead>
            {/* Baris header 1: judul */}
            <tr className="bg-slate-700 text-white">
              <th className="border border-slate-600 px-3 py-2 text-left sticky left-0 bg-slate-700 z-20 min-w-[170px]">
                Vulnerability / Asset
              </th>
              {assets.map((a) => (
                <th
                  key={a.id}
                  className="border border-slate-600 px-1 py-2 text-center min-w-[36px] w-[36px] font-normal"
                  title={`${a.name}\nNilai: ${fmtJ(toJuta(a.total_value))} juta IDR`}
                >
                  <div className="text-[9px] leading-tight max-w-[34px] mx-auto line-clamp-2 break-words text-center">
                    {a.name.length > 8 ? a.name.substring(0, 8) + '…' : a.name}
                  </div>
                </th>
              ))}
              <th className="border border-slate-600 px-2 py-2 text-center min-w-[100px] bg-blue-800 whitespace-nowrap">
                Aggregate Impact<br />(juta IDR)
              </th>
            </tr>
            {/* Baris header 2: nilai moneter aset */}
            <tr className="bg-slate-100">
              <td className="border border-gray-300 px-3 py-1 text-gray-500 italic sticky left-0 bg-slate-100 z-20 text-[10px]">
                ← Nilai Aset (juta IDR)
              </td>
              {assets.map((a) => (
                <td
                  key={a.id}
                  className="border border-gray-300 text-center font-mono text-[9px] py-1 bg-blue-50 text-blue-700 font-bold"
                  title={`Nilai: ${fmtJ(toJuta(a.total_value))} juta`}
                >
                  {fmtJ(toJuta(a.total_value))}
                </td>
              ))}
              <td className="border border-gray-300 text-center text-[10px] text-gray-400 italic py-1">
                Σ(A × V)
              </td>
            </tr>
          </thead>
          <tbody>
            {vulnerabilities.map((vuln, idx) => {
              const agg = m1Agg[vuln.id] ?? 0;
              const ratio = maxAgg > 0 ? agg / maxAgg : 0;
              return (
                <tr key={vuln.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td
                    className="border border-gray-300 px-3 py-1.5 sticky left-0 z-10 font-medium text-gray-800 whitespace-nowrap"
                    style={{ background: idx % 2 === 0 ? 'white' : '#f9fafb' }}
                    title={`${vuln.name}: ${vuln.description}`}
                  >
                    {vuln.name}
                  </td>
                  {assets.map((asset) => (
                    <MCell
                      key={asset.id}
                      value={weights[mk(vuln.id, asset.id)] ?? 0}
                      onClick={() => toggle(vuln.id, asset.id)}
                    />
                  ))}
                  <td className={`border border-blue-300 text-center font-mono text-xs font-bold min-w-[100px] h-8 px-1 whitespace-nowrap
                    ${ratio >= 0.67 ? 'bg-red-100 text-red-800' : ratio >= 0.34 ? 'bg-yellow-100 text-yellow-800' : agg > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                    {fmtJ(agg)} juta
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-1">
        * Hover header kolom untuk melihat nama lengkap & nilai aset. Klik sel untuk mengubah bobot (0→1→2→3→0).
      </p>

      {/* Peringkat */}
      <div className="mt-5">
        <h3 className="font-semibold text-gray-700 mb-2 text-sm">Peringkat Impact (Kerentanan)</h3>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-200 px-3 py-1.5 text-left text-xs">Rank</th>
              <th className="border border-gray-200 px-3 py-1.5 text-left text-xs">Kerentanan</th>
              <th className="border border-gray-200 px-3 py-1.5 text-right text-xs">Aggregate Impact (juta IDR)</th>
              <th className="border border-gray-200 px-3 py-1.5 text-center text-xs">Level</th>
            </tr>
          </thead>
          <tbody>
            {[...vulnerabilities]
              .sort((a, b) => (m1Agg[b.id] ?? 0) - (m1Agg[a.id] ?? 0))
              .map((v, i) => {
                const s = m1Agg[v.id] ?? 0;
                const max = Math.max(0, ...Object.values(m1Agg));
                const r = max > 0 ? s / max : 0;
                const lvl = r >= 0.67 ? 3 : r >= 0.34 ? 2 : s > 0 ? 1 : 0;
                return (
                  <tr key={v.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="border border-gray-200 px-3 py-1.5 font-mono text-xs">{i + 1}</td>
                    <td className="border border-gray-200 px-3 py-1.5 text-xs">{v.name}</td>
                    <td className={`border border-gray-200 px-3 py-1.5 text-right font-mono font-bold text-xs ${CELL_CLS[lvl]}`}>
                      {fmtJ(s)}
                    </td>
                    <td className={`border border-gray-200 px-3 py-1.5 text-center text-xs ${CELL_CLS[lvl]}`}>
                      {SCALE_LABEL[lvl]}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Grid Matriks 2 ───────────────────────────────────────────────────────────

const Matrix2Grid: React.FC<{
  weights: WeightMap;
  setWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  m1Agg: Record<number, number>;
  m2Agg: Record<number, number>;
  vulnerabilities: ReturnType<typeof useData>['vulnerabilities'];
  threats: ReturnType<typeof useData>['threats'];
}> = ({ weights, setWeights, m1Agg, m2Agg, vulnerabilities, threats }) => {
  const toggle = useCallback(
    (threatId: number, vulnId: number) => {
      const k = mk(threatId, vulnId);
      setWeights((p) => ({ ...p, [k]: cycle(p[k] ?? 0) }));
    },
    [setWeights]
  );
  const maxAgg = Math.max(0, ...Object.values(m2Agg));

  return (
    <div>
      <div className="mb-3 bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm text-orange-800">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-orange-600" />
          <div>
            <strong>Rumus Matriks 2:</strong> Aggregate (Threat Importance) = Σ (I × T)<br />
            I = Aggregate Impact dari Matriks 1 (juta IDR) &nbsp;|&nbsp; T = Bobot Ancaman (0–3)<br />
            <span className="text-xs">Contoh: (1.535 × 3) + (1.400 × 3) + ... = Threat Importance</span>
          </div>
        </div>
      </div>
      <Legend />
      <div className="overflow-auto rounded-lg border border-gray-300 shadow-sm">
        <table className="border-collapse text-xs" style={{ minWidth: 'max-content' }}>
          <thead>
            <tr className="bg-orange-700 text-white">
              <th className="border border-orange-600 px-3 py-2 text-left sticky left-0 bg-orange-700 z-20 min-w-[170px]">
                Threat / Vulnerability
              </th>
              {vulnerabilities.map((v) => (
                <th
                  key={v.id}
                  className="border border-orange-600 px-1 py-2 text-center min-w-[60px] w-[60px] font-normal"
                  title={`${v.name}\nImpact: ${fmtJ(m1Agg[v.id] ?? 0)} juta`}
                >
                  <div className="text-[9px] leading-tight max-w-[58px] mx-auto line-clamp-2 break-words">
                    {v.name.length > 10 ? v.name.substring(0, 10) + '…' : v.name}
                  </div>
                </th>
              ))}
              <th className="border border-orange-600 px-2 py-2 text-center min-w-[110px] bg-orange-900 whitespace-nowrap">
                Threat Importance<br />(juta IDR)
              </th>
            </tr>
            {/* Agregat dampak dari Matriks 1 */}
            <tr className="bg-orange-50">
              <td className="border border-gray-300 px-3 py-1 text-gray-500 italic sticky left-0 bg-orange-50 z-20 text-[10px]">
                ← Aggregate Impact (M1)
              </td>
              {vulnerabilities.map((v) => (
                <td
                  key={v.id}
                  className="border border-gray-300 text-center font-mono text-[9px] py-1 bg-blue-100 text-blue-800 font-bold"
                  title={`Impact ${v.name}: ${fmtJ(m1Agg[v.id] ?? 0)} juta`}
                >
                  {fmtJ(m1Agg[v.id] ?? 0)}
                </td>
              ))}
              <td className="border border-gray-300 text-center text-[10px] text-gray-400 italic py-1">
                Σ(I × T)
              </td>
            </tr>
          </thead>
          <tbody>
            {threats.map((threat, idx) => {
              const agg = m2Agg[threat.id] ?? 0;
              const ratio = maxAgg > 0 ? agg / maxAgg : 0;
              return (
                <tr key={threat.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td
                    className="border border-gray-300 px-3 py-1.5 sticky left-0 z-10 font-medium text-gray-800 whitespace-nowrap"
                    style={{ background: idx % 2 === 0 ? 'white' : '#f9fafb' }}
                  >
                    {threat.name}
                  </td>
                  {vulnerabilities.map((vuln) => (
                    <MCell
                      key={vuln.id}
                      value={weights[mk(threat.id, vuln.id)] ?? 0}
                      onClick={() => toggle(threat.id, vuln.id)}
                    />
                  ))}
                  <td className={`border border-orange-300 text-center font-mono text-xs font-bold min-w-[110px] h-8 px-1 whitespace-nowrap
                    ${ratio >= 0.67 ? 'bg-red-100 text-red-800' : ratio >= 0.34 ? 'bg-yellow-100 text-yellow-800' : agg > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                    {fmtJ(agg)} juta
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-1">
        * Baris biru di header = nilai Aggregate Impact dari Matriks 1, digunakan sebagai I dalam rumus Σ(I × T).
      </p>

      {/* Peringkat */}
      <div className="mt-5">
        <h3 className="font-semibold text-gray-700 mb-2 text-sm">Peringkat Threat Importance</h3>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-200 px-3 py-1.5 text-left text-xs">Rank</th>
              <th className="border border-gray-200 px-3 py-1.5 text-left text-xs">Ancaman</th>
              <th className="border border-gray-200 px-3 py-1.5 text-right text-xs">Threat Importance (juta IDR)</th>
              <th className="border border-gray-200 px-3 py-1.5 text-center text-xs">Level</th>
            </tr>
          </thead>
          <tbody>
            {[...threats]
              .sort((a, b) => (m2Agg[b.id] ?? 0) - (m2Agg[a.id] ?? 0))
              .map((t, i) => {
                const s = m2Agg[t.id] ?? 0;
                const max = Math.max(0, ...Object.values(m2Agg));
                const r = max > 0 ? s / max : 0;
                const lvl = r >= 0.67 ? 3 : r >= 0.34 ? 2 : s > 0 ? 1 : 0;
                return (
                  <tr key={t.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="border border-gray-200 px-3 py-1.5 font-mono text-xs">{i + 1}</td>
                    <td className="border border-gray-200 px-3 py-1.5 text-xs">{t.name}</td>
                    <td className={`border border-gray-200 px-3 py-1.5 text-right font-mono font-bold text-xs ${CELL_CLS[lvl]}`}>
                      {fmtJ(s)}
                    </td>
                    <td className={`border border-gray-200 px-3 py-1.5 text-center text-xs ${CELL_CLS[lvl]}`}>
                      {SCALE_LABEL[lvl]}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Grid Matriks 3 ───────────────────────────────────────────────────────────

const Matrix3Grid: React.FC<{
  weights: WeightMap;
  setWeights: React.Dispatch<React.SetStateAction<WeightMap>>;
  m2Agg: Record<number, number>;
  m3Agg: Record<number, number>;
  threats: ReturnType<typeof useData>['threats'];
  controls: ReturnType<typeof useData>['controls'];
}> = ({ weights, setWeights, m2Agg, m3Agg, threats, controls }) => {
  const toggle = useCallback(
    (controlId: number, threatId: number) => {
      const k = mk(controlId, threatId);
      setWeights((p) => ({ ...p, [k]: cycle(p[k] ?? 0) }));
    },
    [setWeights]
  );
  const maxAgg = Math.max(0, ...Object.values(m3Agg));

  return (
    <div>
      <div className="mb-3 bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-green-600" />
          <div>
            <strong>Rumus Matriks 3:</strong> Aggregate (Value of Control) = Σ (T × C)<br />
            T = Threat Importance dari Matriks 2 &nbsp;|&nbsp; C = Bobot Kontrol (0–3)<br />
            <span className="text-xs">Contoh: (11.040,8 × 3) + (8.005,8 × 3) + ... = Value of Control</span>
          </div>
        </div>
      </div>
      <Legend />
      <div className="overflow-auto rounded-lg border border-gray-300 shadow-sm">
        <table className="border-collapse text-xs" style={{ minWidth: 'max-content' }}>
          <thead>
            <tr className="bg-green-700 text-white">
              <th className="border border-green-600 px-3 py-2 text-left sticky left-0 bg-green-700 z-20 min-w-[190px]">
                Control / Threat
              </th>
              {threats.map((t) => (
                <th
                  key={t.id}
                  className="border border-green-600 px-1 py-2 text-center min-w-[60px] w-[60px] font-normal"
                  title={`${t.name}\nThreat Importance: ${fmtJ(m2Agg[t.id] ?? 0)} juta`}
                >
                  <div className="text-[9px] leading-tight max-w-[58px] mx-auto line-clamp-2 break-words">
                    {t.name.length > 10 ? t.name.substring(0, 10) + '…' : t.name}
                  </div>
                </th>
              ))}
              <th className="border border-green-600 px-2 py-2 text-center min-w-[110px] bg-green-900 whitespace-nowrap">
                Value of Control<br />(juta IDR)
              </th>
            </tr>
            {/* Tingkat kepentingan ancaman dari Matriks 2 */}
            <tr className="bg-green-50">
              <td className="border border-gray-300 px-3 py-1 text-gray-500 italic sticky left-0 bg-green-50 z-20 text-[10px]">
                ← Threat Importance (M2)
              </td>
              {threats.map((t) => (
                <td
                  key={t.id}
                  className="border border-gray-300 text-center font-mono text-[9px] py-1 bg-orange-100 text-orange-800 font-bold"
                  title={`Threat Importance ${t.name}: ${fmtJ(m2Agg[t.id] ?? 0)} juta`}
                >
                  {fmtJ(m2Agg[t.id] ?? 0)}
                </td>
              ))}
              <td className="border border-gray-300 text-center text-[10px] text-gray-400 italic py-1">
                Σ(T × C)
              </td>
            </tr>
          </thead>
          <tbody>
            {controls.map((ctrl, idx) => {
              const agg = m3Agg[ctrl.id] ?? 0;
              const ratio = maxAgg > 0 ? agg / maxAgg : 0;
              return (
                <tr key={ctrl.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td
                    className="border border-gray-300 px-3 py-1.5 sticky left-0 z-10 font-medium text-gray-800 whitespace-nowrap"
                    style={{ background: idx % 2 === 0 ? 'white' : '#f9fafb' }}
                    title={`${ctrl.name} (${ctrl.type})`}
                  >
                    <span>{ctrl.name}</span>
                    <span className={`ml-1.5 text-[9px] px-1 rounded ${ctrl.type === 'Preventive' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>
                      {ctrl.type === 'Preventive' ? 'P' : 'D'}
                    </span>
                  </td>
                  {threats.map((threat) => (
                    <MCell
                      key={threat.id}
                      value={weights[mk(ctrl.id, threat.id)] ?? 0}
                      onClick={() => toggle(ctrl.id, threat.id)}
                    />
                  ))}
                  <td className={`border border-green-300 text-center font-mono text-xs font-bold min-w-[110px] h-8 px-1 whitespace-nowrap
                    ${ratio >= 0.67 ? 'bg-red-100 text-red-800' : ratio >= 0.34 ? 'bg-yellow-100 text-yellow-800' : agg > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                    {fmtJ(agg)} juta
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-1">
        * Baris oranye di header = Threat Importance dari Matriks 2, digunakan sebagai T dalam rumus Σ(T × C).
      </p>

      {/* Peringkat */}
      <div className="mt-5">
        <h3 className="font-semibold text-gray-700 mb-2 text-sm">Peringkat Value of Control</h3>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-200 px-3 py-1.5 text-left text-xs">Rank</th>
              <th className="border border-gray-200 px-3 py-1.5 text-left text-xs">Kontrol</th>
              <th className="border border-gray-200 px-3 py-1.5 text-center text-xs">Tipe</th>
              <th className="border border-gray-200 px-3 py-1.5 text-right text-xs">Value of Control (juta IDR)</th>
              <th className="border border-gray-200 px-3 py-1.5 text-center text-xs">Prioritas</th>
            </tr>
          </thead>
          <tbody>
            {[...controls]
              .sort((a, b) => (m3Agg[b.id] ?? 0) - (m3Agg[a.id] ?? 0))
              .map((c, i) => {
                const s = m3Agg[c.id] ?? 0;
                const max = Math.max(0, ...Object.values(m3Agg));
                const r = max > 0 ? s / max : 0;
                const lvl = r >= 0.67 ? 3 : r >= 0.34 ? 2 : s > 0 ? 1 : 0;
                return (
                  <tr key={c.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="border border-gray-200 px-3 py-1.5 font-mono text-xs">{i + 1}</td>
                    <td className="border border-gray-200 px-3 py-1.5 text-xs">{c.name}</td>
                    <td className="border border-gray-200 px-3 py-1.5 text-center text-xs">
                      <span className={`px-2 py-0.5 rounded-full ${c.type === 'Preventive' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                        {c.type}
                      </span>
                    </td>
                    <td className={`border border-gray-200 px-3 py-1.5 text-right font-mono font-bold text-xs ${CELL_CLS[lvl]}`}>
                      {fmtJ(s)}
                    </td>
                    <td className={`border border-gray-200 px-3 py-1.5 text-center text-xs ${CELL_CLS[lvl]}`}>
                      {lvl === 3 ? '🔴 Critical' : lvl === 2 ? '🟡 High' : lvl === 1 ? '🟢 Normal' : '⚪ N/A'}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Komponen Utama ───────────────────────────────────────────────────────────

export const RiskMapping: React.FC = () => {
  const {
    assets, vulnerabilities, threats, controls,
    assetVulnerabilities, vulnerabilityThreats, threatControls,
  } = useData();

  // ── Inisialisasi bobot dari data pivot ──
  const [m1Weights, setM1Weights] = useState<WeightMap>(() => {
    const map: WeightMap = {};
    assetVulnerabilities.forEach((av) => {
      map[mk(av.vulnerability_id, av.asset_id)] = av.impact_scale;
    });
    return map;
  });

  const [m2Weights, setM2Weights] = useState<WeightMap>(() => {
    const map: WeightMap = {};
    vulnerabilityThreats.forEach((vt) => {
      map[mk(vt.threat_id, vt.vulnerability_id)] = vt.likelihood_scale;
    });
    return map;
  });

  const [m3Weights, setM3Weights] = useState<WeightMap>(() => {
    const map: WeightMap = {};
    threatControls.forEach((tc) => {
      map[mk(tc.control_id, tc.threat_id)] = tc.mitigation_scale ?? 0;
    });
    return map;
  });

  // ── Perhitungan Berjenjang ────────────────────────────────────────────────
  // Matriks 1: Dampak = Σ (A × V)  — A dalam juta IDR, V = bobot 0-3
  const m1Agg = useMemo<Record<number, number>>(() => {
    const r: Record<number, number> = {};
    vulnerabilities.forEach((vuln) => {
      let sum = 0;
      assets.forEach((asset) => {
        const w = m1Weights[mk(vuln.id, asset.id)] ?? 0;
        sum += toJuta(asset.total_value) * w;
      });
      r[vuln.id] = Math.round(sum * 10) / 10;
    });
    return r;
  }, [vulnerabilities, assets, m1Weights]);

  // Matriks 2: Kepentingan Ancaman = Σ (I × T)  — I dari M1 (juta), T = bobot 0-3
  const m2Agg = useMemo<Record<number, number>>(() => {
    const r: Record<number, number> = {};
    threats.forEach((threat) => {
      let sum = 0;
      vulnerabilities.forEach((vuln) => {
        const w = m2Weights[mk(threat.id, vuln.id)] ?? 0;
        sum += (m1Agg[vuln.id] ?? 0) * w;
      });
      r[threat.id] = Math.round(sum * 10) / 10;
    });
    return r;
  }, [threats, vulnerabilities, m1Agg, m2Weights]);

  // Matriks 3: Nilai Kontrol = Σ (T × C)  — T dari M2, C = bobot 0-3
  const m3Agg = useMemo<Record<number, number>>(() => {
    const r: Record<number, number> = {};
    controls.forEach((ctrl) => {
      let sum = 0;
      threats.forEach((threat) => {
        const w = m3Weights[mk(ctrl.id, threat.id)] ?? 0;
        sum += (m2Agg[threat.id] ?? 0) * w;
      });
      r[ctrl.id] = Math.round(sum * 10) / 10;
    });
    return r;
  }, [controls, threats, m2Agg, m3Weights]);

  // ── Reset ──────────────────────────────────────────────────────────────────
  const handleReset = () => {
    const m1: WeightMap = {};
    assetVulnerabilities.forEach((av) => { m1[mk(av.vulnerability_id, av.asset_id)] = av.impact_scale; });
    setM1Weights(m1);
    const m2: WeightMap = {};
    vulnerabilityThreats.forEach((vt) => { m2[mk(vt.threat_id, vt.vulnerability_id)] = vt.likelihood_scale; });
    setM2Weights(m2);
    const m3: WeightMap = {};
    threatControls.forEach((tc) => { m3[mk(tc.control_id, tc.threat_id)] = tc.mitigation_scale ?? 0; });
    setM3Weights(m3);
  };

  // ── Ekspor Excel ──────────────────────────────────────────────────────────
  const handleExport = () => {
    const wb = XLSX.utils.book_new();

    // Lembar 1: Aset/Kerentanan
    const s1: any[][] = [
      ['Rumus: Aggregate Impact = Σ(A × V)  |  A = Nilai Aset (juta IDR), V = Bobot Hubungan (0-3)'],
      ['Vulnerability / Asset', ...assets.map((a) => a.name), 'Aggregate Impact (juta IDR)'],
      ['Nilai Aset (juta IDR)', ...assets.map((a) => toJuta(a.total_value)), 'Σ(A × V)'],
    ];
    vulnerabilities.forEach((vuln) => {
      const row: any[] = [vuln.name];
      assets.forEach((asset) => row.push(m1Weights[mk(vuln.id, asset.id)] ?? 0));
      row.push(m1Agg[vuln.id] ?? 0);
      s1.push(row);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s1), 'M1-Asset-Vulnerability');

    // Lembar 2: Kerentanan/Ancaman
    const s2: any[][] = [
      ['Rumus: Threat Importance = Σ(I × T)  |  I = Impact dari M1 (juta IDR), T = Bobot Ancaman (0-3)'],
      ['Threat / Vulnerability', ...vulnerabilities.map((v) => v.name), 'Threat Importance (juta IDR)'],
      ['Impact Aggregate (M1)', ...vulnerabilities.map((v) => m1Agg[v.id] ?? 0), 'Σ(I × T)'],
    ];
    threats.forEach((threat) => {
      const row: any[] = [threat.name];
      vulnerabilities.forEach((vuln) => row.push(m2Weights[mk(threat.id, vuln.id)] ?? 0));
      row.push(m2Agg[threat.id] ?? 0);
      s2.push(row);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s2), 'M2-Vulnerability-Threat');

    // Lembar 3: Ancaman/Kontrol
    const s3: any[][] = [
      ['Rumus: Value of Control = Σ(T × C)  |  T = Threat Importance dari M2, C = Bobot Kontrol (0-3)'],
      ['Control / Threat', ...threats.map((t) => t.name), 'Value of Control (juta IDR)'],
      ['Threat Importance (M2)', ...threats.map((t) => m2Agg[t.id] ?? 0), 'Σ(T × C)'],
    ];
    controls.forEach((ctrl) => {
      const row: any[] = [`${ctrl.name} (${ctrl.type})`];
      threats.forEach((threat) => row.push(m3Weights[mk(ctrl.id, threat.id)] ?? 0));
      row.push(m3Agg[ctrl.id] ?? 0);
      s3.push(row);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s3), 'M3-Threat-Control');

    XLSX.writeFile(wb, 'Siladen_Risk_Matrices.xlsx');
  };

  // ── Pilihan ringkasan ─────────────────────────────────────────────────────
  const topVuln = [...vulnerabilities].sort((a, b) => (m1Agg[b.id] ?? 0) - (m1Agg[a.id] ?? 0))[0];
  const topThreat = [...threats].sort((a, b) => (m2Agg[b.id] ?? 0) - (m2Agg[a.id] ?? 0))[0];
  const topCtrl = [...controls].sort((a, b) => (m3Agg[b.id] ?? 0) - (m3Agg[a.id] ?? 0))[0];

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      {/* ── Bagian Kepala ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Risk Matrix Analysis</h1>
          <p className="text-gray-500 text-sm">
            Siladen Resort — Perhitungan Berjenjang: Asset/Vulnerability → Vulnerability/Threat → Threat/Control
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset} className="flex items-center gap-2 text-sm">
            <RefreshCw className="w-4 h-4" /> Reset
          </Button>
          <Button onClick={handleExport} className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white text-sm">
            <Download className="w-4 h-4" /> Export Excel (3 Sheet)
          </Button>
        </div>
      </div>

      {/* ── Alur Kerja ── */}
      <div className="bg-gradient-to-r from-blue-50 via-orange-50 to-green-50 rounded-xl border border-gray-200 p-4">
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          {[
            { label: 'Assets', sub: `${assets.length} item`, color: 'bg-slate-700' },
            null,
            { label: 'Vulnerabilities', sub: `${vulnerabilities.length} item`, color: 'bg-blue-600' },
            null,
            { label: 'Threats', sub: `${threats.length} item`, color: 'bg-orange-600' },
            null,
            { label: 'Controls', sub: `${controls.length} item`, color: 'bg-green-600' },
          ].map((item, i) =>
            item === null ? (
              <div key={i} className="flex flex-col items-center">
                <ArrowRight className="w-5 h-5 text-gray-400" />
                <span className="text-[9px] text-gray-400">Matriks {Math.ceil(i / 2)}</span>
              </div>
            ) : (
              <div key={i} className="flex flex-col items-center">
                <span className={`${item.color} text-white px-4 py-2 rounded-lg font-semibold shadow text-sm`}>
                  {item.label}
                </span>
                <span className="text-[10px] text-gray-400 mt-1">{item.sub}</span>
              </div>
            )
          )}
        </div>
        <p className="text-center text-xs text-gray-400 mt-2">
          Formula: M1 = Σ(A×V) &nbsp;→&nbsp; M2 = Σ(I×T) &nbsp;→&nbsp; M3 = Σ(TI×C) &nbsp;| Semua nilai dalam juta IDR
        </p>
      </div>

      {/* ── Kartu Ringkasan ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-xs text-blue-500 uppercase tracking-wide">Highest Impact Vulnerability</p>
          <p className="font-bold text-blue-900 mt-0.5 text-sm">{topVuln?.name ?? '—'}</p>
          <p className="font-mono text-blue-700 mt-0.5">{fmtJ(topVuln ? (m1Agg[topVuln.id] ?? 0) : 0)} <span className="text-xs">juta IDR</span></p>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <p className="text-xs text-orange-500 uppercase tracking-wide">Highest Threat Importance</p>
          <p className="font-bold text-orange-900 mt-0.5 text-sm">{topThreat?.name ?? '—'}</p>
          <p className="font-mono text-orange-700 mt-0.5">{fmtJ(topThreat ? (m2Agg[topThreat.id] ?? 0) : 0)} <span className="text-xs">juta IDR</span></p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-xs text-green-500 uppercase tracking-wide">Highest Value of Control</p>
          <p className="font-bold text-green-900 mt-0.5 text-sm">{topCtrl?.name ?? '—'}</p>
          <p className="font-mono text-green-700 mt-0.5">{fmtJ(topCtrl ? (m3Agg[topCtrl.id] ?? 0) : 0)} <span className="text-xs">juta IDR</span></p>
        </div>
      </div>

      {/* ── Tab Utama ── */}
      <Tabs defaultValue="mapping" className="w-full">
        <TabsList className="mb-4 bg-gray-100 p-1 rounded-lg h-auto flex-wrap gap-1">
          <TabsTrigger value="mapping" className="data-[state=active]:bg-gray-700 data-[state=active]:text-white rounded-md px-4 py-2 text-sm">
            🔗 Mapping & Bobot
          </TabsTrigger>
          <TabsTrigger value="m1" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white rounded-md px-4 py-2 text-sm">
            📊 Matriks 1: Asset/Vuln
          </TabsTrigger>
          <TabsTrigger value="m2" className="data-[state=active]:bg-orange-600 data-[state=active]:text-white rounded-md px-4 py-2 text-sm">
            ⚡ Matriks 2: Vuln/Threat
          </TabsTrigger>
          <TabsTrigger value="m3" className="data-[state=active]:bg-green-600 data-[state=active]:text-white rounded-md px-4 py-2 text-sm">
            🛡 Matriks 3: Threat/Control
          </TabsTrigger>
        </TabsList>

        {/* ── Tab: Penyiapan Pemetaan ── */}
        <TabsContent value="mapping" className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="font-bold text-gray-800 mb-1">Mapping & Penentuan Bobot Hubungan</h2>
          <p className="text-sm text-gray-500 mb-5">
            Gunakan panel di bawah ini untuk menetapkan bobot (0–3) pada setiap hubungan antar entitas.
            Perubahan di sini akan langsung memperbarui semua perhitungan matriks secara otomatis.
          </p>

          <Collapsible
            title="Langkah 1: Asset → Vulnerability (Tentukan bobot dampak aset terhadap kerentanan)"
            badge={`${assets.length} Aset × ${vulnerabilities.length} Kerentanan`}
            color="blue"
          >
            <MappingAssetVuln
              weights={m1Weights}
              setWeights={setM1Weights}
              assets={assets}
              vulnerabilities={vulnerabilities}
            />
          </Collapsible>

          <Collapsible
            title="Langkah 2: Vulnerability → Threat (Tentukan bobot ancaman yang diakibatkan kerentanan)"
            badge={`${vulnerabilities.length} Kerentanan × ${threats.length} Ancaman`}
            color="orange"
          >
            <MappingVulnThreat
              weights={m2Weights}
              setWeights={setM2Weights}
              m1Agg={m1Agg}
              vulnerabilities={vulnerabilities}
              threats={threats}
            />
          </Collapsible>

          <Collapsible
            title="Langkah 3: Threat → Control (Tentukan bobot mitigasi kontrol terhadap ancaman)"
            badge={`${threats.length} Ancaman × ${controls.length} Kontrol`}
            color="green"
          >
            <MappingThreatControl
              weights={m3Weights}
              setWeights={setM3Weights}
              m2Agg={m2Agg}
              threats={threats}
              controls={controls}
            />
          </Collapsible>
        </TabsContent>

        {/* ── Tab: Matriks 1 ── */}
        <TabsContent value="m1" className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="font-bold text-gray-800 mb-1">Matriks 1 — Asset / Vulnerability</h2>
          <p className="text-sm text-gray-500 mb-4">
            Klik sel di tabel untuk mengubah bobot hubungan (0→1→2→3→0). Aggregate Impact dihitung secara real-time.
          </p>
          <Matrix1Grid
            weights={m1Weights}
            setWeights={setM1Weights}
            m1Agg={m1Agg}
            assets={assets}
            vulnerabilities={vulnerabilities}
          />
        </TabsContent>

        {/* ── Tab: Matriks 2 ── */}
        <TabsContent value="m2" className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="font-bold text-gray-800 mb-1">Matriks 2 — Vulnerability / Threat</h2>
          <p className="text-sm text-gray-500 mb-4">
            Aggregate Impact dari Matriks 1 digunakan sebagai nilai I dalam rumus Σ(I × T).
          </p>
          <Matrix2Grid
            weights={m2Weights}
            setWeights={setM2Weights}
            m1Agg={m1Agg}
            m2Agg={m2Agg}
            vulnerabilities={vulnerabilities}
            threats={threats}
          />
        </TabsContent>

        {/* ── Tab: Matriks 3 ── */}
        <TabsContent value="m3" className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="font-bold text-gray-800 mb-1">Matriks 3 — Threat / Control</h2>
          <p className="text-sm text-gray-500 mb-4">
            Threat Importance dari Matriks 2 digunakan sebagai nilai T dalam rumus Σ(T × C).
          </p>
          <Matrix3Grid
            weights={m3Weights}
            setWeights={setM3Weights}
            m2Agg={m2Agg}
            m3Agg={m3Agg}
            threats={threats}
            controls={controls}
          />
        </TabsContent>
      </Tabs>

      {/* ── Referensi Rumus ── */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-3 text-sm">Referensi Formula Perhitungan Berjenjang</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
            <p className="font-semibold text-blue-800 text-sm mb-1">Matriks 1 — Asset / Vulnerability</p>
            <p className="font-mono text-sm text-blue-700 bg-blue-100 rounded px-2 py-1 mb-2">Σ (A × V)</p>
            <p className="text-xs text-gray-600">A = Nilai Aset (juta IDR)</p>
            <p className="text-xs text-gray-600">V = Bobot Hubungan (0–3)</p>
            <p className="text-xs font-semibold text-blue-700 mt-1">→ Aggregate Impact (juta IDR)</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-3 border border-orange-100">
            <p className="font-semibold text-orange-800 text-sm mb-1">Matriks 2 — Vulnerability / Threat</p>
            <p className="font-mono text-sm text-orange-700 bg-orange-100 rounded px-2 py-1 mb-2">Σ (I × T)</p>
            <p className="text-xs text-gray-600">I = Impact dari Matriks 1</p>
            <p className="text-xs text-gray-600">T = Bobot Ancaman (0–3)</p>
            <p className="text-xs font-semibold text-orange-700 mt-1">→ Threat Importance (juta IDR)</p>
          </div>
          <div className="bg-green-50 rounded-lg p-3 border border-green-100">
            <p className="font-semibold text-green-800 text-sm mb-1">Matriks 3 — Threat / Control</p>
            <p className="font-mono text-sm text-green-700 bg-green-100 rounded px-2 py-1 mb-2">Σ (T × C)</p>
            <p className="text-xs text-gray-600">T = Threat Importance dari M2</p>
            <p className="text-xs text-gray-600">C = Bobot Kontrol (0–3)</p>
            <p className="text-xs font-semibold text-green-700 mt-1">→ Value of Control (juta IDR)</p>
          </div>
        </div>
      </div>
    </div>
  );
};
