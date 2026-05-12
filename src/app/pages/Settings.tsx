import React, { useState } from 'react';
import {
  Terminal, Database, HardDrive, CheckCircle, Copy,
  ChevronDown, ChevronUp, Globe, FolderOpen, Server,
  Wifi, WifiOff, Loader2, AlertTriangle, Monitor,
  Package, Play, RefreshCw, Layers, ArrowRight,
  FileCode, Settings as SettingsIcon, Cpu,
} from 'lucide-react';
import { useData } from '../context/DataContext';

// ─── Blok Kode ────────────────────────────────────────────────────────────────
const Code: React.FC<{ children: string; lang?: string }> = ({ children, lang = 'bash' }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(children).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <div className="rounded-lg overflow-hidden border border-gray-700">
      <div className="flex items-center justify-between bg-gray-800 px-4 py-1.5">
        <span className="text-xs text-gray-400 font-mono">{lang}</span>
        <button onClick={copy} className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors">
          {copied ? <CheckCircle className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Tersalin!' : 'Salin'}
        </button>
      </div>
      <pre className="bg-gray-900 text-green-300 px-4 py-3 text-sm font-mono overflow-x-auto whitespace-pre">{children}</pre>
    </div>
  );
};

// ─── Kartu Langkah ────────────────────────────────────────────────────────────
const Step: React.FC<{
  num: number | string;
  title: string;
  badge?: string;
  badgeColor?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  done?: boolean;
}> = ({ num, title, badge, badgeColor = 'bg-blue-100 text-blue-700', children, defaultOpen = false, done }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`border rounded-xl overflow-hidden ${done ? 'border-green-300' : 'border-gray-200'}`}>
      <button
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center gap-3 px-5 py-4 text-left transition-colors ${
          done ? 'bg-green-50 hover:bg-green-100' : 'bg-white hover:bg-gray-50'
        }`}
      >
        <span className={`w-8 h-8 rounded-full text-sm font-bold flex items-center justify-center shrink-0 ${
          done ? 'bg-green-500 text-white' : 'bg-blue-600 text-white'
        }`}>
          {done ? '✓' : num}
        </span>
        <span className="font-semibold text-gray-900 flex-1">{title}</span>
        {badge && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${badgeColor}`}>{badge}</span>
        )}
        {open ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-5 pt-3 bg-white border-t border-gray-100 space-y-3">
          {children}
        </div>
      )}
    </div>
  );
};

// ─── Kotak Informasi ──────────────────────────────────────────────────────────
const Info: React.FC<{ type?: 'info' | 'warn' | 'success' | 'tip'; children: React.ReactNode }> = ({
  type = 'info', children,
}) => {
  const styles = {
    info:    'bg-blue-50 border-blue-200 text-blue-800',
    warn:    'bg-yellow-50 border-yellow-200 text-yellow-800',
    success: 'bg-green-50 border-green-200 text-green-800',
    tip:     'bg-purple-50 border-purple-200 text-purple-800',
  };
  const icons = {
    info:    <Globe className="w-4 h-4 shrink-0 mt-0.5" />,
    warn:    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />,
    success: <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />,
    tip:     <Cpu className="w-4 h-4 shrink-0 mt-0.5" />,
  };
  return (
    <div className={`flex gap-2 text-sm p-3 rounded-lg border ${styles[type]}`}>
      {icons[type]}
      <span>{children}</span>
    </div>
  );
};

// ─── Informasi Penyimpanan ────────────────────────────────────────────────────
const StorageInfo: React.FC = () => {
  const { assets, vulnerabilities, threats, controls, maintenanceSchedules, auditLogs, connectionMode } = useData();
  const items = [
    { label: 'Assets', count: assets.length, color: 'bg-blue-100 text-blue-800' },
    { label: 'Vulnerabilities', count: vulnerabilities.length, color: 'bg-yellow-100 text-yellow-800' },
    { label: 'Threats', count: threats.length, color: 'bg-red-100 text-red-800' },
    { label: 'Controls', count: controls.length, color: 'bg-green-100 text-green-800' },
    { label: 'Maintenance', count: maintenanceSchedules.length, color: 'bg-purple-100 text-purple-800' },
    { label: 'Audit Logs', count: auditLogs.length, color: 'bg-gray-100 text-gray-800' },
  ];
  const totalBytes = (() => {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? '';
      if (key.startsWith('siladen_v1_')) total += (localStorage.getItem(key) ?? '').length * 2;
    }
    return total;
  })();
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${connectionMode === 'api' ? 'bg-green-100' : 'bg-yellow-100'}`}>
          <Database className={`w-5 h-5 ${connectionMode === 'api' ? 'text-green-600' : 'text-yellow-600'}`} />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">Data Sekarang Diambil Dari</h3>
          <p className="text-xs text-gray-500">
            {connectionMode === 'api' ? 'MySQL via REST API (backend aktif)' :
             connectionMode === 'offline' ? 'localStorage browser (backend tidak aktif)' : 'Mendeteksi...'}
          </p>
        </div>
        <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${
          connectionMode === 'api' ? 'bg-green-100 text-green-700' :
          connectionMode === 'offline' ? 'bg-yellow-100 text-yellow-700' :
          'bg-gray-100 text-gray-600'
        }`}>
          {connectionMode === 'api' ? '● MySQL' : connectionMode === 'offline' ? '● localStorage' : '● ...'}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        {items.map((item) => (
          <div key={item.label} className={`rounded-lg px-3 py-2 ${item.color}`}>
            <p className="text-xl font-bold">{item.count}</p>
            <p className="text-xs">{item.label}</p>
          </div>
        ))}
      </div>
      {connectionMode === 'offline' && (
        <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
          <HardDrive className="w-3.5 h-3.5" />
          <span>localStorage: ~{(totalBytes / 1024).toFixed(1)} KB digunakan</span>
        </div>
      )}
    </div>
  );
};

// ─── Utama ────────────────────────────────────────────────────────────────────
export const Settings: React.FC = () => {
  const { connectionMode } = useData();

  return (
    <div className="max-w-3xl mx-auto space-y-8">

      {/* ── Bagian Kepala ── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-blue-600" />
          Panduan Menjalankan di Lokal (Cursor)
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Panduan lengkap dari download kode hingga sistem berjalan penuh dengan MySQL
        </p>
      </div>

      {/* ── Status Koneksi ── */}
      {connectionMode === 'loading' && (
        <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl p-4">
          <Loader2 className="w-5 h-5 text-gray-500 animate-spin shrink-0" />
          <div>
            <p className="font-semibold text-gray-700">Mendeteksi backend...</p>
            <p className="text-xs text-gray-500">Mencoba terhubung ke http://localhost:3001</p>
          </div>
        </div>
      )}
      {connectionMode === 'api' && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-300 rounded-xl p-4">
          <div className="w-9 h-9 bg-green-100 rounded-lg flex items-center justify-center shrink-0">
            <Wifi className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="font-semibold text-green-800">✅ Backend MySQL sudah aktif!</p>
            <p className="text-xs text-green-700">Data diambil langsung dari database MySQL lokal. Semua CRUD tersimpan permanen.</p>
          </div>
        </div>
      )}
      {connectionMode === 'offline' && (
        <div className="flex items-center gap-3 bg-yellow-50 border border-yellow-300 rounded-xl p-4">
          <div className="w-9 h-9 bg-yellow-100 rounded-lg flex items-center justify-center shrink-0">
            <WifiOff className="w-5 h-5 text-yellow-600" />
          </div>
          <div>
            <p className="font-semibold text-yellow-800">⚠️ Mode Offline — Backend tidak terdeteksi</p>
            <p className="text-xs text-yellow-700">Data sementara di localStorage. Ikuti panduan di bawah untuk mengaktifkan MySQL.</p>
          </div>
        </div>
      )}

      {/* ── Status Data ── */}
      <StorageInfo />

      {/* ── Arsitektur ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-500" /> Arsitektur Sistem
        </h3>
        <div className="flex items-center gap-2 flex-wrap text-sm">
          {[
            { label: 'Cursor / Browser', sub: 'http://localhost:5173', color: 'bg-blue-100 text-blue-800 border-blue-200' },
            { label: 'Express API', sub: 'http://localhost:3001', color: 'bg-green-100 text-green-800 border-green-200' },
            { label: 'MySQL', sub: 'localhost:3306', color: 'bg-orange-100 text-orange-800 border-orange-200' },
          ].map((n, i, arr) => (
            <React.Fragment key={n.label}>
              <div className={`border rounded-xl px-4 py-3 text-center min-w-[130px] ${n.color}`}>
                <p className="font-bold">{n.label}</p>
                <code className="text-xs opacity-75">{n.sub}</code>
              </div>
              {i < arr.length - 1 && <ArrowRight className="w-5 h-5 text-gray-400 shrink-0" />}
            </React.Fragment>
          ))}
        </div>
        <div className="mt-3 grid sm:grid-cols-3 gap-2 text-xs text-gray-600">
          <div className="bg-blue-50 rounded-lg px-3 py-2">📁 <strong>Frontend</strong> — React + Vite + Tailwind. Folder root proyek.</div>
          <div className="bg-green-50 rounded-lg px-3 py-2">⚙️ <strong>Backend</strong> — Node.js + Express. Folder <code>/backend</code>.</div>
          <div className="bg-orange-50 rounded-lg px-3 py-2">🗄️ <strong>Database</strong> — MySQL. Install terpisah di komputer Anda.</div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          BAGIAN A — PRASYARAT
      ══════════════════════════════════════════════ */}
      <section>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2 pb-2 border-b border-gray-200">
          <Package className="w-5 h-5 text-gray-500" />
          A — Prasyarat (Install Sekali Saja)
        </h2>
        <div className="space-y-3">

          <Step num="A1" title="Install Node.js versi 18 atau lebih baru" defaultOpen>
            <Info type="info">
              Download dari <strong>nodejs.org</strong> — pilih versi <strong>LTS</strong>.
              Node.js sudah termasuk npm secara otomatis.
            </Info>
            <p className="text-sm text-gray-600">Verifikasi instalasi:</p>
            <Code lang="bash (Terminal Cursor)">{`node --version
# Harus tampil: v18.x.x atau lebih baru

npm --version
# Harus tampil: 9.x.x atau lebih baru`}</Code>
          </Step>

          <Step num="A2" title="Install MySQL / XAMPP / MariaDB">
            <div className="space-y-3">
              <Info type="tip">
                <strong>Rekomendasi termudah:</strong> Install <strong>XAMPP</strong> — sudah include MySQL (MariaDB) siap pakai tanpa konfigurasi tambahan.
              </Info>
              <div className="grid sm:grid-cols-3 gap-2 text-xs">
                {[
                  { label: '🏆 XAMPP (Mudah)', url: 'apachefriends.org', desc: 'Cukup klik Start → MySQL di Control Panel', color: 'bg-green-50 border-green-200' },
                  { label: 'MySQL Community', url: 'dev.mysql.com/downloads', desc: 'Install MySQL Server standalone', color: 'bg-blue-50 border-blue-200' },
                  { label: 'MariaDB', url: 'mariadb.org/download', desc: 'Compatible 100% dengan MySQL', color: 'bg-orange-50 border-orange-200' },
                ].map(({ label, url, desc, color }) => (
                  <div key={label} className={`border rounded-lg p-3 ${color}`}>
                    <p className="font-semibold text-gray-800 mb-1">{label}</p>
                    <code className="text-gray-500 text-[11px] block mb-1">{url}</code>
                    <p className="text-gray-600">{desc}</p>
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-600">Pastikan MySQL berjalan di port 3306:</p>
              <Code lang="bash">{`# Windows — buka XAMPP Control Panel → klik Start pada MySQL
# Mac (Homebrew)
brew services start mysql
# Linux
sudo systemctl start mysql`}</Code>
            </div>
          </Step>

          <Step num="A3" title="Cursor sudah terpasang">
            <Info type="success">Anda sudah menggunakan Cursor, lewati langkah ini ✓</Info>
          </Step>

        </div>
      </section>

      {/* ══════════════════════════════════════════════
          BAGIAN B — DOWNLOAD KODE
      ══════════════════════════════════════════════ */}
      <section>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2 pb-2 border-b border-gray-200">
          <FolderOpen className="w-5 h-5 text-blue-500" />
          B — Download & Buka di Cursor
        </h2>
        <div className="space-y-3">

          <Step num="B1" title="Export kode dari Figma Make" defaultOpen>
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-sm">
                <span className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">1</span>
                <span>Di Figma Make, klik tombol <strong>Export</strong> (pojok kanan atas) → pilih <strong>"Download ZIP"</strong></span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <span className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">2</span>
                <span>Ekstrak ZIP ke folder pilihan Anda, misalnya:</span>
              </div>
              <div className="ml-7">
                <Code lang="path">{`C:\\Projects\\siladen-dashboard\\     ← Windows
/Users/nama/Projects/siladen-dashboard/  ← Mac/Linux`}</Code>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <span className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">3</span>
                <span>Di Cursor: <strong>File → Open Folder</strong> → pilih folder <code className="bg-gray-100 px-1 rounded">siladen-dashboard</code></span>
              </div>
            </div>
            <Info type="tip">
              Setelah folder terbuka di Cursor, struktur yang terlihat harus ada folder <code>src/</code>, <code>backend/</code>, dan file <code>package.json</code> di root.
            </Info>
          </Step>

          <Step num="B2" title="Struktur folder yang harus ada">
            <Code lang="struktur folder">{`siladen-dashboard/
├── src/                    ← Kode React frontend
│   └── app/
│       ├── context/        ← DataContext, AuthContext
│       ├── pages/          ← Dashboard, Inventory, dll
│       └── services/api.ts ← HTTP client ke backend
├── backend/                ← Server Node.js + Express
│   ├── routes/             ← Endpoint API per entitas
│   ├── server.js           ← Entry point backend
│   ├── setup.js            ← Script buat DB + tabel + seed
│   ├── db.js               ← Koneksi MySQL pool
│   ├── schema.sql          ← Definisi tabel SQL
│   └── .env.example        ← Template konfigurasi
├── package.json            ← Dependencies frontend
└── vite.config.ts`}</Code>
          </Step>

        </div>
      </section>

      {/* ══════════════════════════════════════════════
          BAGIAN C — PENYIAPAN FRONTEND
      ══════════════════════════════════════════════ */}
      <section>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2 pb-2 border-b border-gray-200">
          <Monitor className="w-5 h-5 text-blue-500" />
          C — Setup & Jalankan Frontend
        </h2>
        <div className="space-y-3">

          <Step num="C1" title="Buka Terminal di Cursor" defaultOpen>
            <Info type="tip">
              Di Cursor: <strong>Terminal → New Terminal</strong> (atau tekan <code>Ctrl+`</code> Windows / <code>Cmd+`</code> Mac).
              Terminal otomatis terbuka di folder root proyek.
            </Info>
          </Step>

          <Step num="C2" title="Install dependencies frontend" defaultOpen>
            <p className="text-sm text-gray-600">Pastikan Anda berada di folder root (bukan di dalam <code>backend/</code>):</p>
            <Code lang="bash — Terminal 1 (Frontend)">{`npm install`}</Code>
            <p className="text-xs text-gray-500">Proses ini mengunduh semua package React, Tailwind, Recharts, dll. Membutuhkan beberapa menit pertama kali.</p>
          </Step>

          <Step num="C3" title="Jalankan frontend" defaultOpen>
            <Code lang="bash — Terminal 1 (Frontend)">{`npm run dev`}</Code>
            <p className="text-sm text-gray-600">Output yang diharapkan:</p>
            <Code lang="output">{`  VITE v6.x.x  ready in 500ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/`}</Code>
            <Info type="success">
              Buka browser → <strong>http://localhost:5173</strong>.
              Aplikasi akan tampil dalam mode <em>Offline (localStorage)</em> sampai backend dijalankan.
            </Info>
          </Step>

        </div>
      </section>

      {/* ══════════════════════════════════════════════
          BAGIAN D — PENYIAPAN BACKEND + MySQL
      ══════════════════════════════════════════════ */}
      <section>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2 pb-2 border-b border-gray-200">
          <Server className="w-5 h-5 text-green-500" />
          D — Setup Backend + MySQL (Data Permanen)
        </h2>
        <div className="space-y-3">

          <Step num="D1" title="Buka terminal KEDUA di Cursor" defaultOpen>
            <Info type="tip">
              Klik ikon <strong>+</strong> di panel terminal Cursor untuk membuka terminal baru.
              Terminal 1 tetap berjalan untuk frontend, Terminal 2 untuk backend.
            </Info>
            <Code lang="bash — Terminal 2 (Backend)">{`cd backend`}</Code>
          </Step>

          <Step num="D2" title="Buat file .env dari template" defaultOpen>
            <Code lang="bash — Terminal 2">{`# Windows (Command Prompt)
copy .env.example .env

# Mac / Linux
cp .env.example .env`}</Code>
            <p className="text-sm text-gray-600 mt-2">
              Atau bisa buat manual: klik kanan folder <code>backend/</code> di Explorer Cursor → <strong>New File</strong> → beri nama <code>.env</code>
            </p>
          </Step>

          <Step num="D3" title="Edit file .env — isi password MySQL Anda" defaultOpen>
            <p className="text-sm text-gray-600">
              Buka file <code>backend/.env</code> di Cursor dan isi sesuai konfigurasi MySQL Anda:
            </p>
            <Code lang="backend/.env">{`# ── Wajib diisi ──────────────────────────
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=isi_password_mysql_anda_disini

# ── Nama database (akan dibuat otomatis) ─
DB_NAME=siladen_risk_db

# ── Port backend ─────────────────────────
PORT=3001

# ── URL frontend ─────────────────────────
FRONTEND_URL=http://localhost:5173

# ── Key untuk endpoint reset (admin) ─────
ADMIN_KEY=siladen-reset-2026`}</Code>
            <Info type="warn">
              Jika menggunakan <strong>XAMPP</strong>, password MySQL biasanya <strong>kosong</strong> (tidak perlu diisi).
              Cukup tulis: <code>DB_PASSWORD=</code>
            </Info>
            <Info type="tip">
              Jika menggunakan <strong>MySQL Workbench</strong> atau installer resmi, password adalah yang Anda buat saat instalasi.
            </Info>
          </Step>

          <Step num="D4" title="Install dependencies backend" defaultOpen>
            <Code lang="bash — Terminal 2">{`npm install`}</Code>
            <p className="text-xs text-gray-500">Menginstall: express, mysql2, cors, dotenv, nodemon</p>
          </Step>

          <Step num="D5" title="Setup database — buat tabel + isi data awal" defaultOpen>
            <p className="text-sm text-gray-600">
              Jalankan perintah ini <strong>sekali saja</strong>. Script akan otomatis membuat database, semua 9 tabel, dan mengisi data seed:
            </p>
            <Code lang="bash — Terminal 2">{`node setup.js`}</Code>
            <p className="text-sm text-gray-600">Output yang diharapkan:</p>
            <Code lang="output">{`🔧 Membuat database...
📋 Membuat tabel...
🌱 Mengisi data awal (seed)...
✅ Setup selesai! Database dan data awal sudah siap.`}</Code>
            <Info type="warn">
              Jika muncul error <code>ECONNREFUSED</code> → MySQL belum berjalan. Hidupkan MySQL dulu (XAMPP → Start MySQL).
            </Info>
            <Info type="warn">
              Jika muncul error <code>ER_ACCESS_DENIED</code> → password di <code>.env</code> salah. Periksa kembali.
            </Info>
          </Step>

          <Step num="D6" title="Jalankan backend server" defaultOpen>
            <Code lang="bash — Terminal 2">{`npm run dev`}</Code>
            <p className="text-sm text-gray-600">Output yang diharapkan:</p>
            <Code lang="output">{`🏝️  Siladen Resort Risk Dashboard — Backend API
   Running at: http://localhost:3001
   Frontend:   http://localhost:5173

08:45:21  GET    /api/health`}</Code>
            <Info type="success">
              Backend berhasil berjalan! Sekarang refresh browser frontend → badge di navbar akan berubah menjadi <strong>🟢 MySQL Connected</strong> dan semua data diambil dari MySQL.
            </Info>
          </Step>

        </div>
      </section>

      {/* ══════════════════════════════════════════════
          RINGKASAN TERMINAL
      ══════════════════════════════════════════════ */}
      <section>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2 pb-2 border-b border-gray-200">
          <Play className="w-5 h-5 text-purple-500" />
          E — Cara Menjalankan Setiap Hari (Setelah Setup)
        </h2>
        <div className="bg-gray-900 rounded-xl p-5 space-y-4">
          <p className="text-gray-400 text-sm">Buka 2 terminal di Cursor setiap kali ingin menjalankan sistem:</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-blue-400 text-xs font-semibold mb-2 uppercase tracking-wide">Terminal 1 — Frontend</p>
              <div className="bg-black rounded-lg p-3 font-mono text-sm space-y-1">
                <p className="text-gray-500"># Dari folder root proyek</p>
                <p className="text-green-300">npm run dev</p>
                <p className="text-gray-600 text-xs mt-2">→ http://localhost:5173</p>
              </div>
            </div>
            <div>
              <p className="text-green-400 text-xs font-semibold mb-2 uppercase tracking-wide">Terminal 2 — Backend</p>
              <div className="bg-black rounded-lg p-3 font-mono text-sm space-y-1">
                <p className="text-gray-500"># Masuk ke folder backend</p>
                <p className="text-green-300">cd backend</p>
                <p className="text-green-300">npm run dev</p>
                <p className="text-gray-600 text-xs mt-2">→ http://localhost:3001</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-800 rounded-lg p-3 text-xs text-gray-400">
            <p className="text-yellow-300 font-semibold mb-1">⚡ Tips Cursor: Jalankan keduanya sekaligus</p>
            <p>Buka Terminal → Split Terminal (icon split) agar bisa lihat log frontend dan backend dalam satu layar.</p>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          PEMECAHAN MASALAH
      ══════════════════════════════════════════════ */}
      <section>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2 pb-2 border-b border-gray-200">
          <RefreshCw className="w-5 h-5 text-red-500" />
          F — Troubleshooting Error Umum
        </h2>
        <div className="space-y-3">
          {[
            {
              problem: 'Error: ECONNREFUSED 127.0.0.1:3306',
              cause: 'MySQL belum berjalan',
              fix: 'Hidupkan MySQL: XAMPP → Start MySQL / brew services start mysql',
            },
            {
              problem: 'Error: ER_ACCESS_DENIED_ERROR',
              cause: 'Password di .env salah',
              fix: 'Buka backend/.env → periksa DB_PASSWORD. Jika XAMPP, coba kosongkan (DB_PASSWORD=)',
            },
            {
              problem: 'Badge tetap "Offline" setelah backend dijalankan',
              cause: 'CORS atau port berbeda',
              fix: 'Pastikan FRONTEND_URL di .env sesuai persis dengan URL frontend. Refresh browser dengan Ctrl+Shift+R (hard refresh).',
            },
            {
              problem: "Cannot find module 'express' / 'mysql2'",
              cause: 'npm install belum dijalankan di folder backend',
              fix: 'cd backend → npm install',
            },
            {
              problem: "'vite' is not recognized / npm run dev error di frontend",
              cause: 'npm install belum dijalankan di root',
              fix: 'Pastikan ada di folder ROOT (bukan di backend/) → npm install → npm run dev',
            },
            {
              problem: 'node setup.js — Error: Table already exists',
              cause: 'Setup pernah dijalankan sebelumnya',
              fix: 'Aman, setup.js otomatis skip jika data sudah ada. Tidak ada masalah.',
            },
          ].map(({ problem, cause, fix }) => (
            <div key={problem} className="border border-red-200 bg-red-50 rounded-xl p-4">
              <p className="font-mono text-sm font-semibold text-red-800 mb-1">{problem}</p>
              <p className="text-xs text-red-600 mb-2"><strong>Penyebab:</strong> {cause}</p>
              <p className="text-xs text-gray-700"><strong>✅ Solusi:</strong> {fix}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          ENDPOINT API
      ══════════════════════════════════════════════ */}
      <section>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <FileCode className="w-4 h-4 text-blue-500" />
            Verifikasi API — Cek di Browser atau Postman
          </h3>
          <p className="text-sm text-gray-600 mb-3">
            Setelah backend berjalan, buka URL ini di browser untuk memastikan API bekerja:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-3 py-2 font-semibold text-gray-600">URL</th>
                  <th className="text-left px-3 py-2 font-semibold text-gray-600">Hasil yang diharapkan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[
                  ['http://localhost:3001/api/health', '{"status":"ok",...}'],
                  ['http://localhost:3001/api/assets', '[{"id":1,"name":"AC Unit - Lobby",...},...]'],
                  ['http://localhost:3001/api/vulnerabilities', '[{"id":1,"name":"Aging Components",...},...]'],
                  ['http://localhost:3001/api/threats', '[{"id":1,"name":"Hardware Failure",...},...]'],
                  ['http://localhost:3001/api/controls', '[{"id":1,"name":"Preventive Maintenance",...},...]'],
                ].map(([url, result]) => (
                  <tr key={url as string} className="hover:bg-gray-50">
                    <td className="px-3 py-2">
                      <a href={url as string} target="_blank" rel="noreferrer"
                        className="font-mono text-blue-600 hover:underline text-[11px]">
                        {url as string}
                      </a>
                    </td>
                    <td className="px-3 py-2 font-mono text-gray-500 text-[11px] truncate max-w-[200px]">{result as string}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

    </div>
  );
};
