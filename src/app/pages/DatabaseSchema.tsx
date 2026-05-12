import React, { useState } from 'react';
import {
  Database, Key, Link2, Hash, Type, ToggleLeft,
  ChevronDown, ChevronUp, Calendar, FileText,
  ArrowRight, Info, Table2,
} from 'lucide-react';

// ─── Definisi Tipe ────────────────────────────────────────────────────────────

interface Column {
  name: string;
  type: string;
  nullable?: boolean;
  pk?: boolean;
  fk?: string;
  generated?: boolean;
  default?: string;
  comment?: string;
  autoInc?: boolean;
  enum?: string[];
}

interface TableDef {
  name: string;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  kind: 'entity' | 'pivot';
  description: string;
  columns: Column[];
}

// ─── Definisi Tabel ───────────────────────────────────────────────────────────

const tables: TableDef[] = [
  // ── Entitas ───────────────────────────────────────────────────────────────
  {
    name: 'assets',
    label: 'Assets',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-300',
    kind: 'entity',
    description: 'Aset fisik dan intangible milik Siladen Resort (AC, dapur, komputer, reputasi, dll.)',
    columns: [
      { name: 'id',          type: 'INT',           pk: true,  autoInc: true,  comment: 'Primary Key' },
      { name: 'name',        type: 'VARCHAR(255)',   nullable: false,            comment: 'Nama aset' },
      { name: 'category',    type: 'VARCHAR(100)',   default: "''",              comment: 'Kategori (AC Units, Kitchen, Computer, …)' },
      { name: 'type',        type: 'ENUM',           enum: ['Tangible','Intangible'], default: 'Tangible' },
      { name: 'unit_price',  type: 'DECIMAL(18,2)', default: '0',               comment: 'Harga satuan (Rp)' },
      { name: 'quantity',    type: 'INT',           default: '1',               comment: 'Jumlah unit' },
      { name: 'total_value', type: 'DECIMAL(18,2)', generated: true,            comment: 'unit_price × quantity (STORED generated)' },
      { name: 'created_at',  type: 'TIMESTAMP',     default: 'CURRENT_TIMESTAMP' },
      { name: 'updated_at',  type: 'TIMESTAMP',     default: 'ON UPDATE CURRENT_TIMESTAMP' },
    ],
  },
  {
    name: 'vulnerabilities',
    label: 'Vulnerabilities',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-300',
    kind: 'entity',
    description: 'Kerentanan yang dapat dieksploitasi oleh ancaman (Aging, Lack of Maintenance, dll.)',
    columns: [
      { name: 'id',          type: 'INT',         pk: true, autoInc: true },
      { name: 'name',        type: 'VARCHAR(255)', nullable: false, comment: 'Nama kerentanan' },
      { name: 'description', type: 'TEXT',         default: "''",   comment: 'Penjelasan detail' },
      { name: 'created_at',  type: 'TIMESTAMP',   default: 'CURRENT_TIMESTAMP' },
      { name: 'updated_at',  type: 'TIMESTAMP',   default: 'ON UPDATE CURRENT_TIMESTAMP' },
    ],
  },
  {
    name: 'threats',
    label: 'Threats',
    color: 'text-red-700',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-300',
    kind: 'entity',
    description: 'Ancaman yang dapat menyebabkan kerugian (Hardware Failure, Theft, Fire Hazard, dll.)',
    columns: [
      { name: 'id',          type: 'INT',         pk: true, autoInc: true },
      { name: 'name',        type: 'VARCHAR(255)', nullable: false, comment: 'Nama ancaman' },
      { name: 'description', type: 'TEXT',         default: "''",   comment: 'Penjelasan detail' },
      { name: 'created_at',  type: 'TIMESTAMP',   default: 'CURRENT_TIMESTAMP' },
      { name: 'updated_at',  type: 'TIMESTAMP',   default: 'ON UPDATE CURRENT_TIMESTAMP' },
    ],
  },
  {
    name: 'controls',
    label: 'Controls',
    color: 'text-green-700',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-300',
    kind: 'entity',
    description: 'Kontrol mitigasi risiko: Preventive maupun Detective (Maintenance, CCTV, UPS, dll.)',
    columns: [
      { name: 'id',            type: 'INT',         pk: true, autoInc: true },
      { name: 'name',          type: 'VARCHAR(255)', nullable: false,                comment: 'Nama kontrol' },
      { name: 'type',          type: 'ENUM',         enum: ['Preventive','Detective'], default: 'Preventive' },
      { name: 'cost',          type: 'DECIMAL(18,2)', default: '0',                  comment: 'Biaya implementasi (Rp)' },
      { name: 'effectiveness', type: 'TINYINT',      default: '1',                  comment: '1=Low, 2=Medium, 3=High' },
      { name: 'status',        type: 'ENUM',         enum: ['Active','Pending','Inactive'], default: 'Active' },
      { name: 'created_at',    type: 'TIMESTAMP',    default: 'CURRENT_TIMESTAMP' },
      { name: 'updated_at',    type: 'TIMESTAMP',    default: 'ON UPDATE CURRENT_TIMESTAMP' },
    ],
  },
  {
    name: 'maintenance_schedules',
    label: 'Maintenance Schedules',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-300',
    kind: 'entity',
    description: 'Jadwal pemeliharaan preventif per aset beserta status dan catatan penyelesaian',
    columns: [
      { name: 'id',               type: 'INT',       pk: true, autoInc: true },
      { name: 'asset_id',         type: 'INT',       fk: 'assets.id', nullable: true, comment: 'ON DELETE SET NULL' },
      { name: 'scheduled_date',   type: 'DATE',      nullable: false, comment: 'Tanggal jadwal' },
      { name: 'status',           type: 'ENUM',      enum: ['Pending','Completed','Overdue'], default: 'Pending' },
      { name: 'notes',            type: 'TEXT',      default: "''",   comment: 'Instruksi pemeliharaan' },
      { name: 'priority',         type: 'ENUM',      enum: ['Low','Medium','High'], default: 'Medium' },
      { name: 'assigned_to',        type: 'VARCHAR(255)', nullable: true, comment: 'Nama teknisi (denormalisasi)' },
      { name: 'assigned_to_user_id', type: 'INT',       nullable: true, fk: 'users.id', comment: 'Penugasan resmi' },
      { name: 'completion_date',  type: 'DATE',      nullable: true,  comment: 'Tanggal selesai aktual' },
      { name: 'completion_notes', type: 'TEXT',      nullable: true,  comment: 'Catatan setelah selesai' },
      { name: 'created_at',       type: 'TIMESTAMP', default: 'CURRENT_TIMESTAMP' },
      { name: 'updated_at',       type: 'TIMESTAMP', default: 'ON UPDATE CURRENT_TIMESTAMP' },
    ],
  },
  {
    name: 'maintenance_evidence',
    label: 'Maintenance Evidence',
    color: 'text-fuchsia-700',
    bgColor: 'bg-fuchsia-50',
    borderColor: 'border-fuchsia-300',
    kind: 'entity',
    description: 'Foto bukti pekerjaan per jadwal maintenance; file disimpan di server, metadata di MySQL',
    columns: [
      { name: 'id',                       type: 'INT', pk: true, autoInc: true },
      { name: 'maintenance_schedule_id', type: 'INT', nullable: false, fk: 'maintenance_schedules.id', comment: 'ON DELETE CASCADE' },
      { name: 'uploaded_by_user_id',      type: 'INT', nullable: true, fk: 'users.id', comment: 'Siapa mengunggah' },
      { name: 'stored_filename',          type: 'VARCHAR(255)', nullable: false, comment: 'Nama file di disk' },
      { name: 'original_filename',        type: 'VARCHAR(255)', default: "''" },
      { name: 'mime_type',                type: 'VARCHAR(150)', default: "''" },
      { name: 'file_size',                type: 'INT', default: '0' },
      { name: 'created_at',               type: 'TIMESTAMP', default: 'CURRENT_TIMESTAMP' },
    ],
  },
  {
    name: 'audit_logs',
    label: 'Audit Logs',
    color: 'text-gray-700',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-300',
    kind: 'entity',
    description: 'Log semua aktivitas pengguna (siapa, apa, kapan) — append-only, tidak pernah diedit',
    columns: [
      { name: 'id',        type: 'INT',         pk: true, autoInc: true },
      { name: 'user',      type: 'VARCHAR(255)', nullable: false, comment: 'Nama pengguna (dari AuthContext)' },
      { name: 'action',    type: 'TEXT',         nullable: false, comment: 'Deskripsi aksi yang dilakukan' },
      { name: 'timestamp', type: 'TIMESTAMP',    default: 'CURRENT_TIMESTAMP', comment: 'INDEX idx_timestamp' },
    ],
  },
  // ── Tabel Pivot ───────────────────────────────────────────────────────────
  {
    name: 'asset_vulnerabilities',
    label: 'asset_vulnerabilities',
    color: 'text-orange-700',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-300',
    kind: 'pivot',
    description: 'Pivot M1 — Asset × Vulnerability dengan bobot impact_scale (0–3). Digunakan perhitungan M1: Σ(A×V)',
    columns: [
      { name: 'asset_id',         type: 'INT', pk: true, fk: 'assets.id',          comment: 'ON DELETE CASCADE' },
      { name: 'vulnerability_id', type: 'INT', pk: true, fk: 'vulnerabilities.id', comment: 'ON DELETE CASCADE' },
      { name: 'impact_scale',     type: 'TINYINT', default: '0', comment: '0=Not Relevant · 1=Low · 2=Medium · 3=High' },
    ],
  },
  {
    name: 'vulnerability_threats',
    label: 'vulnerability_threats',
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-300',
    kind: 'pivot',
    description: 'Pivot M2 — Vulnerability × Threat dengan bobot likelihood_scale (0–3). Digunakan perhitungan M2: Σ(I×T)',
    columns: [
      { name: 'vulnerability_id', type: 'INT', pk: true, fk: 'vulnerabilities.id', comment: 'ON DELETE CASCADE' },
      { name: 'threat_id',        type: 'INT', pk: true, fk: 'threats.id',         comment: 'ON DELETE CASCADE' },
      { name: 'likelihood_scale', type: 'TINYINT', default: '0', comment: '0=Not Relevant · 1=Low · 2=Medium · 3=High' },
    ],
  },
  {
    name: 'threat_controls',
    label: 'threat_controls',
    color: 'text-teal-700',
    bgColor: 'bg-teal-50',
    borderColor: 'border-teal-300',
    kind: 'pivot',
    description: 'Pivot M3 — Threat × Control dengan bobot mitigation_scale (0–3). Digunakan perhitungan M3: Σ(T×C)',
    columns: [
      { name: 'threat_id',        type: 'INT', pk: true, fk: 'threats.id',  comment: 'ON DELETE CASCADE' },
      { name: 'control_id',       type: 'INT', pk: true, fk: 'controls.id', comment: 'ON DELETE CASCADE' },
      { name: 'mitigation_scale', type: 'TINYINT', default: '0', comment: '0=Not Relevant · 1=Low · 2=Medium · 3=High' },
    ],
  },
];

// ─── Fungsi Bantu ─────────────────────────────────────────────────────────────

const typeColor = (type: string) => {
  if (type === 'INT' || type === 'TINYINT') return 'text-blue-600';
  if (type.startsWith('VARCHAR') || type === 'TEXT') return 'text-green-600';
  if (type.startsWith('DECIMAL')) return 'text-yellow-700';
  if (type === 'DATE' || type === 'TIMESTAMP') return 'text-purple-600';
  if (type === 'ENUM') return 'text-rose-600';
  return 'text-gray-600';
};

// ─── Kartu Tabel ──────────────────────────────────────────────────────────────

const TableCard: React.FC<{ table: TableDef }> = ({ table }) => {
  const [open, setOpen] = useState(true);

  return (
    <div className={`border rounded-xl overflow-hidden ${table.borderColor}`}>
      {/* Bagian kepala */}
      <button
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center gap-3 px-5 py-4 ${table.bgColor} hover:opacity-90 transition text-left`}
      >
        <div className={`p-2 rounded-lg bg-white border ${table.borderColor} shrink-0`}>
          <Table2 className={`w-4 h-4 ${table.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <code className={`font-bold font-mono text-sm ${table.color}`}>{table.name}</code>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${
              table.kind === 'pivot'
                ? 'bg-white border-orange-300 text-orange-700'
                : 'bg-white border-gray-300 text-gray-600'
            }`}>
              {table.kind === 'pivot' ? '🔗 Pivot / Junction' : '📋 Entity'}
            </span>
            <span className="text-xs text-gray-500">
              {table.columns.length} kolom
            </span>
          </div>
          <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{table.description}</p>
        </div>
        <div className="shrink-0">
          {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </button>

      {/* Deskripsi */}
      {open && (
        <div className="bg-white border-t border-gray-100">
          <div className={`px-5 py-2 text-xs text-gray-600 flex items-start gap-2 ${table.bgColor} border-b ${table.borderColor}`}>
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            {table.description}
          </div>

          {/* Kolom */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-2 font-semibold text-gray-600 w-1/4">Kolom</th>
                  <th className="text-left px-4 py-2 font-semibold text-gray-600 w-1/5">Tipe Data</th>
                  <th className="text-left px-4 py-2 font-semibold text-gray-600 w-1/6">Atribut</th>
                  <th className="text-left px-4 py-2 font-semibold text-gray-600 w-1/5">Default</th>
                  <th className="text-left px-4 py-2 font-semibold text-gray-600">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {table.columns.map((col) => (
                  <tr key={col.name} className="hover:bg-gray-50">
                    {/* Nama kolom */}
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1.5">
                        {col.pk && (
                          <span title="Primary Key">
                            <Key className="w-3 h-3 text-yellow-500 shrink-0" />
                          </span>
                        )}
                        {col.fk && !col.pk && (
                          <span title={`Foreign Key → ${col.fk}`}>
                            <Link2 className="w-3 h-3 text-blue-400 shrink-0" />
                          </span>
                        )}
                        {col.generated && (
                          <span title="Generated Column">
                            <Hash className="w-3 h-3 text-purple-400 shrink-0" />
                          </span>
                        )}
                        <code className="font-mono font-semibold text-gray-800">{col.name}</code>
                        {col.autoInc && (
                          <span className="text-gray-400 text-[10px]">AI</span>
                        )}
                      </div>
                    </td>

                    {/* Tipe */}
                    <td className="px-4 py-2">
                      <span className={`font-mono ${typeColor(col.type)}`}>{col.type}</span>
                      {col.enum && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {col.enum.map((v) => (
                            <span key={v} className="bg-gray-100 text-gray-600 text-[10px] px-1.5 py-0.5 rounded font-mono">
                              '{v}'
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Atribut */}
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap gap-1">
                        {col.pk      && <Badge color="yellow">PK</Badge>}
                        {col.fk      && <Badge color="blue" title={col.fk}>FK</Badge>}
                        {col.generated && <Badge color="purple">STORED</Badge>}
                        {col.nullable === false && <Badge color="red">NOT NULL</Badge>}
                        {col.nullable === true   && <Badge color="gray">NULL</Badge>}
                      </div>
                    </td>

                    {/* Bawaan */}
                    <td className="px-4 py-2">
                      {col.default
                        ? <code className="text-gray-500 font-mono">{col.default}</code>
                        : <span className="text-gray-300">—</span>
                      }
                    </td>

                    {/* Komentar */}
                    <td className="px-4 py-2 text-gray-500">
                      {col.fk
                        ? <span className="flex items-center gap-1">
                            <ArrowRight className="w-3 h-3 text-blue-400 shrink-0" />
                            <code className="font-mono text-blue-600">{col.fk}</code>
                            {col.comment && <span className="text-gray-400 ml-1">{col.comment}</span>}
                          </span>
                        : col.comment ?? '—'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

const Badge: React.FC<{ color: string; children: React.ReactNode; title?: string }> = ({ color, children, title }) => {
  const colors: Record<string, string> = {
    yellow: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    blue:   'bg-blue-100 text-blue-700 border-blue-200',
    purple: 'bg-purple-100 text-purple-700 border-purple-200',
    red:    'bg-red-100 text-red-700 border-red-200',
    gray:   'bg-gray-100 text-gray-600 border-gray-200',
    green:  'bg-green-100 text-green-700 border-green-200',
  };
  return (
    <span title={title} className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${colors[color] ?? colors.gray}`}>
      {children}
    </span>
  );
};

// ─── Alur ERD ─────────────────────────────────────────────────────────────────

const ERDFlow: React.FC = () => (
  <div className="bg-white rounded-xl border border-gray-200 p-5">
    <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
      <Link2 className="w-4 h-4 text-blue-500" />
      Alur Relasi Antar Tabel (ERD Ringkas)
    </h3>

    {/* Diagram alur */}
    <div className="flex flex-col gap-4">
      {/* Baris 1: tabel entitas */}
      <div className="flex items-center gap-2 flex-wrap">
        <Node color="blue"   label="assets"          sub="26 rows" />
        <Connector label="asset_vulnerabilities" sub="impact_scale 0-3" midColor="orange" />
        <Node color="yellow" label="vulnerabilities" sub="6 rows" />
        <Connector label="vulnerability_threats" sub="likelihood_scale 0-3" midColor="rose" />
        <Node color="red"    label="threats"          sub="6 rows" />
        <Connector label="threat_controls" sub="mitigation_scale 0-3" midColor="teal" />
        <Node color="green"  label="controls"         sub="8 rows" />
      </div>

      {/* Baris 2: pendukung */}
      <div className="flex items-center gap-4 flex-wrap pt-2 border-t border-gray-100">
        <div className="flex items-center gap-2">
          <Node color="purple" label="maintenance_schedules" sub="asset_id FK" />
          <div className="flex items-center gap-1 text-gray-400 text-xs">
            <Link2 className="w-3 h-3" />
            <span>assets.id</span>
          </div>
        </div>
        <div className="w-px h-8 bg-gray-200 hidden sm:block" />
        <Node color="gray" label="audit_logs" sub="append-only" />
      </div>
    </div>

    {/* Legenda */}
    <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-500 border-t border-gray-100 pt-3">
      <span className="flex items-center gap-1.5">
        <Key className="w-3 h-3 text-yellow-500" /> PK — Primary Key
      </span>
      <span className="flex items-center gap-1.5">
        <Link2 className="w-3 h-3 text-blue-400" /> FK — Foreign Key
      </span>
      <span className="flex items-center gap-1.5">
        <Hash className="w-3 h-3 text-purple-400" /> STORED — Generated Column
      </span>
      <span className="flex items-center gap-1.5">
        <ArrowRight className="w-3 h-3 text-orange-500" /> Pivot Table dengan bobot skala
      </span>
    </div>
  </div>
);

const nodeColors: Record<string, string> = {
  blue:   'bg-blue-100 border-blue-300 text-blue-800',
  yellow: 'bg-yellow-100 border-yellow-300 text-yellow-800',
  red:    'bg-red-100 border-red-300 text-red-800',
  green:  'bg-green-100 border-green-300 text-green-800',
  purple: 'bg-purple-100 border-purple-300 text-purple-800',
  gray:   'bg-gray-100 border-gray-300 text-gray-700',
};

const Node: React.FC<{ color: string; label: string; sub: string }> = ({ color, label, sub }) => (
  <div className={`border rounded-lg px-3 py-2 text-center min-w-[120px] ${nodeColors[color] ?? nodeColors.gray}`}>
    <code className="font-mono text-xs font-bold block">{label}</code>
    <span className="text-[10px] opacity-70">{sub}</span>
  </div>
);

const pivotColors: Record<string, string> = {
  orange: 'bg-orange-100 text-orange-700 border-orange-200',
  rose:   'bg-rose-100 text-rose-700 border-rose-200',
  teal:   'bg-teal-100 text-teal-700 border-teal-200',
};

const Connector: React.FC<{ label: string; sub: string; midColor: string }> = ({ label, sub, midColor }) => (
  <div className="flex items-center gap-1 shrink-0">
    <div className="w-3 h-px bg-gray-400" />
    <div className={`border rounded px-2 py-1 text-center ${pivotColors[midColor] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      <code className="font-mono text-[10px] font-bold block">{label}</code>
      <span className="text-[9px] opacity-70">{sub}</span>
    </div>
    <div className="w-3 h-px bg-gray-400" />
    <ArrowRight className="w-3 h-3 text-gray-400" />
  </div>
);

// ─── Halaman Utama ────────────────────────────────────────────────────────────

const entityTables  = tables.filter((t) => t.kind === 'entity');
const pivotTables   = tables.filter((t) => t.kind === 'pivot');

export const DatabaseSchema: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'all' | 'entity' | 'pivot'>('all');

  const displayed =
    activeTab === 'entity' ? entityTables :
    activeTab === 'pivot'  ? pivotTables  :
    tables;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Bagian kepala */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Database className="w-6 h-6 text-blue-600" />
          Database Schema
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Struktur lengkap <strong>9 tabel</strong> MySQL untuk database{' '}
          <code className="bg-gray-100 px-1.5 py-0.5 rounded font-mono text-gray-700">siladen_risk_db</code>
        </p>
      </div>

      {/* Kartu ringkasan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Tabel', value: '9', icon: Table2, color: 'bg-blue-50 text-blue-700 border-blue-200' },
          { label: 'Entity Tables', value: '6', icon: FileText, color: 'bg-green-50 text-green-700 border-green-200' },
          { label: 'Pivot Tables', value: '3', icon: Link2, color: 'bg-orange-50 text-orange-700 border-orange-200' },
          { label: 'Foreign Keys', value: '8', icon: Key, color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className={`border rounded-xl p-4 flex items-center gap-3 ${color}`}>
            <Icon className="w-5 h-5 shrink-0" />
            <div>
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs opacity-80">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ERD */}
      <ERDFlow />

      {/* Penjelasan Matriks Risiko */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Hash className="w-4 h-4 text-purple-500" />
          Pivot Tables & Kalkulasi Matriks Risiko
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            {
              m: 'M1',
              table: 'asset_vulnerabilities',
              formula: 'Σ (unit_price × impact_scale)',
              desc: 'Setiap baris = pasangan Asset-Vulnerability. Kolom impact_scale (0-3) menjadi bobot perkalian dengan nilai aset.',
              color: 'bg-orange-50 border-orange-200 text-orange-800',
            },
            {
              m: 'M2',
              table: 'vulnerability_threats',
              formula: 'Σ (M1_score × likelihood_scale)',
              desc: 'Setiap baris = pasangan Vulnerability-Threat. Skor M1 menjadi input, dikalikan likelihood_scale.',
              color: 'bg-rose-50 border-rose-200 text-rose-800',
            },
            {
              m: 'M3',
              table: 'threat_controls',
              formula: 'Σ (M2_score × mitigation_scale)',
              desc: 'Setiap baris = pasangan Threat-Control. Skor M2 menjadi input, dikalikan efektivitas kontrol.',
              color: 'bg-teal-50 border-teal-200 text-teal-800',
            },
          ].map(({ m, table, formula, desc, color }) => (
            <div key={m} className={`border rounded-xl p-4 ${color}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-bold text-lg">{m}</span>
                <code className="font-mono text-xs opacity-80">{table}</code>
              </div>
              <code className="block text-xs font-mono mb-2 bg-white/50 rounded px-2 py-1">{formula}</code>
              <p className="text-xs opacity-80">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tab filter tabel */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <h2 className="font-bold text-gray-900 text-lg">Detail Tabel</h2>
          <div className="ml-auto flex gap-1 bg-gray-100 rounded-lg p-1">
            {(['all', 'entity', 'pivot'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeTab === tab
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'all' ? `Semua (${tables.length})` : tab === 'entity' ? `Entity (${entityTables.length})` : `Pivot (${pivotTables.length})`}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {displayed.map((table) => (
            <TableCard key={table.name} table={table} />
          ))}
        </div>
      </div>

      {/* Perintah setup */}
      <div className="bg-gray-900 rounded-xl p-5">
        <p className="text-gray-400 text-xs mb-3 flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5" />
          Cara membuat semua tabel ini di MySQL Anda:
        </p>
        <div className="space-y-2">
          {[
            '# Metode A — Script otomatis (recommended):',
            'cd backend && node setup.js',
            '',
            '# Metode B — Import SQL manual:',
            'mysql -u root -p < backend/schema.sql',
          ].map((line, i) => (
            <div key={i} className={`font-mono text-sm ${line.startsWith('#') ? 'text-gray-500' : line === '' ? '' : 'text-green-300'}`}>
              {line || '\u00A0'}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
