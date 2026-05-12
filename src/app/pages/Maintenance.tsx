import React, { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import {
  CheckCircle, Clock, AlertCircle, Plus, Pencil, Trash2,
  Search, Filter, CalendarDays, User as UserIcon, Tag, FileText,
  ClipboardCheck, ChevronDown, X, Wrench, Image as ImageIcon,
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import type { MaintenanceSchedule, MaintenanceEvidence, TechnicianOption, User } from '../types';
import { usersApi, maintenanceApi, API_BASE } from '../services/api';
import { todayYMD, parseYMD, effectiveStatus, formatMaintenanceDate } from '../utils/maintenanceCalendar';

// ─── Fungsi Bantu ─────────────────────────────────────────────────────────────

const daysDiff = (dateStr: string): number => {
  const d = parseYMD(dateStr);
  const t = parseYMD(todayYMD());
  d.setHours(0, 0, 0, 0);
  t.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - t.getTime()) / (1000 * 60 * 60 * 24));
};

const fmtDate = formatMaintenanceDate;

function isMaintenanceAssignee(ms: MaintenanceSchedule, u: User | null | undefined): boolean {
  if (!u) return false;
  if (ms.assigned_to_user_id != null && Number(ms.assigned_to_user_id) === Number(u.id)) return true;
  const a = (ms.assigned_to ?? '').trim();
  return Boolean(a && a === u.name.trim());
}

const PRIORITY_CLS: Record<string, string> = {
  High:   'bg-red-100 text-red-700 border border-red-300',
  Medium: 'bg-yellow-100 text-yellow-700 border border-yellow-300',
  Low:    'bg-green-100 text-green-700 border border-green-300',
};

const STATUS_CLS: Record<string, string> = {
  Pending:   'bg-blue-100 text-blue-700 border border-blue-300',
  Overdue:   'bg-red-100 text-red-700 border border-red-300',
  Completed: 'bg-green-100 text-green-700 border border-green-300',
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  Pending:   <Clock className="w-3.5 h-3.5" />,
  Overdue:   <AlertCircle className="w-3.5 h-3.5" />,
  Completed: <CheckCircle className="w-3.5 h-3.5" />,
};

// ─── Keadaan Form ─────────────────────────────────────────────────────────────

interface FormState {
  asset_id: string;
  scheduled_date: string;
  notes: string;
  priority: 'Low' | 'Medium' | 'High';
  /** ID teknisi dari API (string untuk Select) */
  assigned_to_user_id: string;
  /** Mode offline / nama cadangan */
  assigned_to: string;
}

const EMPTY_FORM: FormState = {
  asset_id: '',
  scheduled_date: '',
  notes: '',
  priority: 'Medium',
  assigned_to_user_id: '',
  assigned_to: '',
};

// ─── Badge Urgensi ────────────────────────────────────────────────────────────

const UrgencyBadge: React.FC<{ schedule: MaintenanceSchedule }> = ({ schedule }) => {
  if (schedule.status === 'Completed') {
    return <span className="text-xs text-gray-400 italic">Selesai {schedule.completion_date ? fmtDate(schedule.completion_date) : ''}</span>;
  }
  const diff = daysDiff(schedule.scheduled_date);
  if (diff < 0) {
    return (
      <span className="text-xs font-semibold text-red-600 flex items-center gap-1">
        <AlertCircle className="w-3 h-3" /> {Math.abs(diff)} hari terlambat
      </span>
    );
  }
  if (diff === 0) {
    return <span className="text-xs font-semibold text-orange-600">⚡ Hari ini!</span>;
  }
  if (diff <= 3) {
    return <span className="text-xs font-semibold text-yellow-600">⚠ {diff} hari lagi</span>;
  }
  return <span className="text-xs text-gray-500">{diff} hari lagi</span>;
};

// ─── Dialog Form Jadwal ───────────────────────────────────────────────────────

const ScheduleFormDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onSave: (form: FormState) => void;
  initialData?: FormState;
  title: string;
  assets: ReturnType<typeof useData>['assets'];
  technicians: TechnicianOption[];
}> = ({ open, onClose, onSave, initialData, title, assets, technicians }) => {
  const [form, setForm] = useState<FormState>(initialData ?? EMPTY_FORM);

  React.useEffect(() => {
    setForm(initialData ?? EMPTY_FORM);
  }, [initialData, open]);

  const set = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const valid = form.asset_id && form.scheduled_date && form.notes.trim();

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-blue-600" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Aset */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Aset <span className="text-red-500">*</span>
            </label>
            <Select value={form.asset_id} onValueChange={(v) => set('asset_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="— pilih aset —" />
              </SelectTrigger>
              <SelectContent>
                {assets.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.name} ({a.category})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Tanggal */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Tanggal Jadwal <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={form.scheduled_date}
              onChange={(e) => set('scheduled_date', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Prioritas */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Prioritas</label>
            <Select value={form.priority} onValueChange={(v) => set('priority', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="High">🔴 High – Segera ditangani</SelectItem>
                <SelectItem value="Medium">🟡 Medium – Dalam waktu dekat</SelectItem>
                <SelectItem value="Low">🟢 Low – Bisa dijadwalkan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Ditugaskan Kepada */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Ditugaskan kepada</label>
            {technicians.length > 0 ? (
              <Select
                value={form.assigned_to_user_id || '__none__'}
                onValueChange={(v) => {
                  if (v === '__none__') {
                    setForm((prev) => ({ ...prev, assigned_to_user_id: '', assigned_to: '' }));
                  } else {
                    const t = technicians.find((x) => String(x.id) === v);
                    setForm((prev) => ({
                      ...prev,
                      assigned_to_user_id: v,
                      assigned_to: t?.name ?? '',
                    }));
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="— pilih teknisi (opsional) —" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— tidak ditugaskan —</SelectItem>
                  {technicians.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name} ({t.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <input
                type="text"
                value={form.assigned_to}
                onChange={(e) => set('assigned_to', e.target.value)}
                placeholder="Nama teknisi (mode offline)..."
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}
            <p className="text-[10px] text-gray-400 mt-1">Penugasan resmi memakai akun teknisi di database.</p>
          </div>

          {/* Catatan */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Catatan Pekerjaan <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Deskripsikan pekerjaan pemeliharaan yang akan dilakukan..."
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button
            onClick={() => { if (valid) { onSave(form); onClose(); } }}
            disabled={!valid}
            className="bg-blue-700 hover:bg-blue-800 text-white"
          >
            Simpan Jadwal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ─── Dialog Penyelesaian ──────────────────────────────────────────────────────

const CompleteDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: (notes: string, files: File[]) => void | Promise<void>;
  assetName: string;
}> = ({ open, onClose, onConfirm, assetName }) => {
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  React.useEffect(() => {
    if (!open) {
      setNotes('');
      setFiles([]);
      setBusy(false);
      setErrMsg('');
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-green-600" />
            Tandai Selesai
          </DialogTitle>
        </DialogHeader>
        <div className="py-3 space-y-3">
          {errMsg && <p className="text-sm text-red-600">{errMsg}</p>}
          <p className="text-sm text-gray-700">
            Konfirmasi penyelesaian pemeliharaan untuk aset: <strong>{assetName}</strong>
          </p>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Catatan Penyelesaian (opsional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tuliskan hasil pekerjaan, temuan, atau rekomendasi lanjutan..."
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Foto bukti (opsional)</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(e.target.files ? Array.from(e.target.files) : [])}
              className="w-full text-xs text-gray-600"
            />
            {files.length > 0 && (
              <p className="text-[10px] text-gray-500 mt-1">{files.length} file dipilih</p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Batal</Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setErrMsg('');
              try {
                await onConfirm(notes, files);
                onClose();
              } catch (e) {
                setErrMsg(e instanceof Error ? e.message : 'Gagal menyimpan');
              } finally {
                setBusy(false);
              }
            }}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <CheckCircle className="w-4 h-4 mr-1" /> {busy ? 'Menyimpan…' : 'Konfirmasi Selesai'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ─── Bukti (foto bukti) ───────────────────────────────────────────────────────

const EvidenceDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  schedule: MaintenanceSchedule | null;
  isAdmin: boolean;
  canUpload: boolean;
}> = ({ open, onClose, schedule, isAdmin, canUpload }) => {
  const [list, setList] = useState<MaintenanceEvidence[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!schedule) return;
    setLoading(true);
    setErr(null);
    try {
      const rows = await maintenanceApi.getEvidence(schedule.id);
      setList(rows);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Gagal memuat bukti');
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [schedule]);

  React.useEffect(() => {
    if (open && schedule) void load();
    if (!open) {
      setList([]);
      setErr(null);
    }
  }, [open, schedule, load]);

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!schedule || !e.target.files?.length) return;
    setUploading(true);
    setErr(null);
    try {
      const files = Array.from(e.target.files);
      await maintenanceApi.uploadEvidence(schedule.id, files);
      e.target.value = '';
      await load();
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : 'Upload gagal');
    } finally {
      setUploading(false);
    }
  };

  const onDelete = async (ev: MaintenanceEvidence) => {
    if (!schedule || !isAdmin) return;
    if (!window.confirm('Hapus foto bukti ini?')) return;
    try {
      await maintenanceApi.deleteEvidence(schedule.id, ev.id);
      await load();
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : 'Gagal menghapus');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-600" />
            Foto bukti pemeliharaan
          </DialogTitle>
        </DialogHeader>
        {schedule && (
          <p className="text-sm text-gray-600">
            Jadwal #{schedule.id} · {fmtDate(schedule.scheduled_date)}
          </p>
        )}
        {canUpload && schedule && (
          <div className="py-2">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Unggah gambar</label>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={(ev) => void onUpload(ev)}
              className="w-full text-xs"
            />
            {uploading && <p className="text-xs text-gray-500 mt-1">Mengunggah…</p>}
          </div>
        )}
        {err && <p className="text-sm text-red-600">{err}</p>}
        {loading ? (
          <p className="text-sm text-gray-500 py-6 text-center">Memuat…</p>
        ) : list.length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">Belum ada foto bukti.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-2">
            {list.map((ev) => (
              <div key={ev.id} className="relative border rounded-lg overflow-hidden bg-gray-50">
                <a href={`${API_BASE}${ev.url}`} target="_blank" rel="noopener noreferrer" className="block aspect-video">
                  <img
                    src={`${API_BASE}${ev.url}`}
                    alt={ev.original_filename}
                    className="w-full h-full object-cover"
                  />
                </a>
                <div className="p-1.5 text-[10px] text-gray-600 truncate" title={ev.original_filename}>
                  {ev.original_filename}
                </div>
                {ev.uploaded_by_name && (
                  <div className="px-1.5 pb-1 text-[10px] text-gray-400">Oleh: {ev.uploaded_by_name}</div>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void onDelete(ev)}
                    className="absolute top-1 right-1 p-1 rounded bg-red-600 text-white text-xs"
                    title="Hapus"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Tutup</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ─── Dialog Hapus ─────────────────────────────────────────────────────────────

const DeleteDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  assetName: string;
}> = ({ open, onClose, onConfirm, assetName }) => (
  <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
    <DialogContent className="max-w-sm">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-red-700">
          <Trash2 className="w-5 h-5" /> Hapus Jadwal
        </DialogTitle>
      </DialogHeader>
      <p className="text-sm text-gray-700 py-2">
        Apakah Anda yakin ingin menghapus jadwal pemeliharaan untuk <strong>{assetName}</strong>?
        Tindakan ini tidak dapat dibatalkan.
      </p>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Batal</Button>
        <Button onClick={() => { onConfirm(); onClose(); }} className="bg-red-600 hover:bg-red-700 text-white">
          Hapus
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

// ─── Komponen Utama ───────────────────────────────────────────────────────────

export const Maintenance: React.FC = () => {
  const {
    maintenanceSchedules,
    assets,
    addMaintenanceSchedule,
    updateMaintenanceSchedule,
    deleteMaintenanceSchedule,
    addAuditLog,
    connectionMode,
  } = useData();
  const { user, isAdmin } = useAuth();

  const [technicians, setTechnicians] = useState<TechnicianOption[]>([]);
  const [evidenceSchedule, setEvidenceSchedule] = useState<MaintenanceSchedule | null>(null);

  React.useEffect(() => {
    if (connectionMode !== 'api' || !isAdmin) {
      setTechnicians([]);
      return;
    }
    usersApi.getTechnicians().then(setTechnicians).catch(() => setTechnicians([]));
  }, [connectionMode, isAdmin]);

  // ── Keadaan filter ────────────────────────────────────────────────────────
  const [filterStatus, setFilterStatus] = useState<'All' | 'Pending' | 'Overdue' | 'Completed'>('All');
  const [filterPriority, setFilterPriority] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [search, setSearch] = useState('');

  // ── Keadaan dialog ────────────────────────────────────────────────────────
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<MaintenanceSchedule | null>(null);
  const [completeTarget, setCompleteTarget] = useState<MaintenanceSchedule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MaintenanceSchedule | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // ── Data turunan ──────────────────────────────────────────────────────────
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(assets.map((a) => a.category)))],
    [assets]
  );

  const enriched = useMemo(
    () =>
      maintenanceSchedules.map((ms) => ({
        ...ms,
        asset: assets.find((a) => a.id === ms.asset_id),
        displayStatus: effectiveStatus(ms),
      })),
    [maintenanceSchedules, assets]
  );

  const filtered = useMemo(() => {
    return enriched.filter((ms) => {
      if (filterStatus !== 'All' && ms.displayStatus !== filterStatus) return false;
      if (filterPriority !== 'All' && ms.priority !== filterPriority) return false;
      if (filterCategory !== 'All' && ms.asset?.category !== filterCategory) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !ms.asset?.name.toLowerCase().includes(q) &&
          !ms.notes.toLowerCase().includes(q) &&
          !(ms.assigned_to ?? '').toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [enriched, filterStatus, filterPriority, filterCategory, search]);

  // Diurutkan: Overdue terlebih dahulu, lalu Pending berdasarkan tanggal, lalu Completed
  const sorted = useMemo(() => {
    const order = { Overdue: 0, Pending: 1, Completed: 2 };
    return [...filtered].sort((a, b) => {
      const orderDiff = order[a.displayStatus] - order[b.displayStatus];
      if (orderDiff !== 0) return orderDiff;
      return parseYMD(a.scheduled_date).getTime() - parseYMD(b.scheduled_date).getTime();
    });
  }, [filtered]);

  // Statistik
  const stats = useMemo(() => ({
    total: maintenanceSchedules.length,
    pending: maintenanceSchedules.filter((ms) => effectiveStatus(ms) === 'Pending').length,
    overdue: maintenanceSchedules.filter((ms) => effectiveStatus(ms) === 'Overdue').length,
    completed: maintenanceSchedules.filter((ms) => effectiveStatus(ms) === 'Completed').length,
    highPriority: maintenanceSchedules.filter((ms) => ms.priority === 'High' && effectiveStatus(ms) !== 'Completed').length,
  }), [maintenanceSchedules]);

  // ── Handler ───────────────────────────────────────────────────────────────
  const handleAdd = (form: FormState) => {
    const asset = assets.find((a) => a.id === Number(form.asset_id));
    const schedDate = form.scheduled_date;
    const today = todayYMD();
    const autoStatus: MaintenanceSchedule['status'] =
      schedDate < today ? 'Overdue' : 'Pending';

    addMaintenanceSchedule({
      asset_id: Number(form.asset_id),
      scheduled_date: schedDate,
      status: autoStatus,
      notes: form.notes,
      priority: form.priority,
      assigned_to_user_id: form.assigned_to_user_id ? Number(form.assigned_to_user_id) : undefined,
      assigned_to: form.assigned_to_user_id
        ? technicians.find((t) => t.id === Number(form.assigned_to_user_id))?.name
        : form.assigned_to.trim() || undefined,
    });
    addAuditLog(user?.name ?? 'User', `Added maintenance schedule for: ${asset?.name}`);
  };

  const handleEdit = (form: FormState) => {
    if (!editTarget) return;
    const asset = assets.find((a) => a.id === Number(form.asset_id));
    const schedDate = form.scheduled_date;
    const today = todayYMD();
    const autoStatus: MaintenanceSchedule['status'] =
      editTarget.status === 'Completed'
        ? 'Completed'
        : schedDate < today
        ? 'Overdue'
        : 'Pending';

    let assignUid: number | null | undefined;
    let assignName: string | null | undefined;
    if (technicians.length > 0) {
      assignUid = form.assigned_to_user_id ? Number(form.assigned_to_user_id) : null;
      assignName = form.assigned_to_user_id
        ? technicians.find((t) => t.id === Number(form.assigned_to_user_id))?.name ?? null
        : null;
    } else {
      assignUid = undefined;
      assignName = form.assigned_to.trim() || undefined;
    }

    updateMaintenanceSchedule(editTarget.id, {
      asset_id: Number(form.asset_id),
      scheduled_date: schedDate,
      status: autoStatus,
      notes: form.notes,
      priority: form.priority,
      assigned_to_user_id: assignUid,
      assigned_to: assignName,
    });
    addAuditLog(user?.name ?? 'User', `Updated maintenance schedule for: ${asset?.name}`);
  };

  const handleComplete = async (schedule: MaintenanceSchedule, completionNotes: string, files: File[]) => {
    const asset = assets.find((a) => a.id === schedule.asset_id);
    await updateMaintenanceSchedule(schedule.id, {
      status: 'Completed',
      completion_date: todayYMD(),
      completion_notes: completionNotes || undefined,
    });
    if (connectionMode === 'api' && files.length > 0) {
      await maintenanceApi.uploadEvidence(schedule.id, files);
    }
    await addAuditLog(user?.name ?? 'User', `Completed maintenance for: ${asset?.name}`);
  };

  const handleDelete = (schedule: MaintenanceSchedule) => {
    const asset = assets.find((a) => a.id === schedule.asset_id);
    deleteMaintenanceSchedule(schedule.id);
    addAuditLog(user?.name ?? 'User', `Deleted maintenance schedule for: ${asset?.name}`);
  };

  // ── Tampilan ──────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── Bagian Kepala ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Maintenance Schedule</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Kelola jadwal pemeliharaan aset Siladen Resort secara terstruktur
          </p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Plus className="w-4 h-4" /> Tambah Jadwal
          </Button>
        )}
      </div>

      {/* ── Kartu Ringkasan ── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Jadwal', value: stats.total, icon: <CalendarDays className="w-5 h-5" />, cls: 'bg-gray-50 border-gray-200 text-gray-700', num: 'text-gray-900' },
          { label: 'Pending', value: stats.pending, icon: <Clock className="w-5 h-5 text-blue-600" />, cls: 'bg-blue-50 border-blue-200 text-blue-700', num: 'text-blue-900' },
          { label: 'Overdue', value: stats.overdue, icon: <AlertCircle className="w-5 h-5 text-red-600" />, cls: 'bg-red-50 border-red-200 text-red-700', num: 'text-red-900' },
          { label: 'Completed', value: stats.completed, icon: <CheckCircle className="w-5 h-5 text-green-600" />, cls: 'bg-green-50 border-green-200 text-green-700', num: 'text-green-900' },
          { label: 'Prioritas Tinggi', value: stats.highPriority, icon: <AlertCircle className="w-5 h-5 text-orange-600" />, cls: 'bg-orange-50 border-orange-200 text-orange-700', num: 'text-orange-900' },
        ].map((s) => (
          <div key={s.label} className={`rounded-lg border p-3 flex items-center gap-3 ${s.cls}`}>
            <div>{s.icon}</div>
            <div>
              <p className={`text-xl font-bold ${s.num}`}>{s.value}</p>
              <p className="text-xs">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Bilah Filter ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        {/* Tab status */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-gray-100">
          <div className="flex gap-1 flex-wrap">
            {(['All', 'Pending', 'Overdue', 'Completed'] as const).map((s) => {
              const count = s === 'All'
                ? stats.total
                : maintenanceSchedules.filter((ms) => effectiveStatus(ms) === s).length;
              return (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5
                    ${filterStatus === s
                      ? s === 'Overdue' ? 'bg-red-600 text-white'
                        : s === 'Completed' ? 'bg-green-600 text-white'
                        : s === 'Pending' ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                    }`}
                >
                  {s !== 'All' && STATUS_ICON[s]}
                  {s}
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${filterStatus === s ? 'bg-white/20' : 'bg-gray-200 text-gray-600'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filter lanjutan
            <ChevronDown className={`w-3 h-3 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Filter lanjutan */}
        {showFilters && (
          <div className="px-4 py-3 flex flex-wrap gap-3 items-end border-b border-gray-100 bg-gray-50">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Prioritas</label>
              <Select value={filterPriority} onValueChange={(v) => setFilterPriority(v as any)}>
                <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">Semua</SelectItem>
                  <SelectItem value="High">🔴 High</SelectItem>
                  <SelectItem value="Medium">🟡 Medium</SelectItem>
                  <SelectItem value="Low">🟢 Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Kategori Aset</label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <button
              onClick={() => { setFilterPriority('All'); setFilterCategory('All'); }}
              className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Reset
            </button>
          </div>
        )}

        {/* Pencarian */}
        <div className="px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aset, catatan, atau teknisi..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="w-4 h-4 text-gray-400 hover:text-gray-700" />
              </button>
            )}
          </div>
        </div>

        {/* ── Tabel Jadwal ── */}
        <div className="overflow-x-auto">
          {sorted.length === 0 ? (
            <div className="text-center py-14 text-gray-400">
              <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">Tidak ada jadwal ditemukan</p>
              <p className="text-sm mt-1">Coba ubah filter atau tambah jadwal baru</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-t border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Aset
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Jadwal & Urgensi
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Prioritas
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Teknisi
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Catatan Pekerjaan
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sorted.map((ms) => (
                  <tr
                    key={ms.id}
                    className={`hover:bg-gray-50 transition-colors ${ms.displayStatus === 'Overdue' ? 'bg-red-50/40' : ''}`}
                  >
                    {/* Aset */}
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900 whitespace-nowrap">{ms.asset?.name ?? '—'}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{ms.asset?.category}</p>
                    </td>

                    {/* Tanggal & Urgensi */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 text-gray-700 whitespace-nowrap">
                        <CalendarDays className="w-3.5 h-3.5 text-gray-400" />
                        {fmtDate(ms.scheduled_date)}
                      </div>
                      <div className="mt-0.5">
                        <UrgencyBadge schedule={ms} />
                      </div>
                    </td>

                    {/* Prioritas */}
                    <td className="px-4 py-3">
                      {ms.priority ? (
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full font-medium ${PRIORITY_CLS[ms.priority]}`}>
                          <Tag className="w-3 h-3" />
                          {ms.priority}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>

                    {/* Teknisi */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 text-gray-700 text-xs whitespace-nowrap">
                        <UserIcon className="w-3.5 h-3.5 text-gray-400" />
                        {ms.assigned_to || <span className="text-gray-400 italic">Belum ditugaskan</span>}
                      </div>
                    </td>

                    {/* Catatan */}
                    <td className="px-4 py-3 max-w-[200px]">
                      <p className="text-xs text-gray-700 line-clamp-2">{ms.notes}</p>
                      {ms.completion_notes && (
                        <p className="text-xs text-green-700 mt-1 line-clamp-1 italic">
                          ✔ {ms.completion_notes}
                        </p>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full font-semibold whitespace-nowrap ${STATUS_CLS[ms.displayStatus]}`}>
                        {STATUS_ICON[ms.displayStatus]}
                        {ms.displayStatus}
                      </span>
                    </td>

                    {/* Aksi */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {connectionMode === 'api' && (isAdmin || isMaintenanceAssignee(ms, user)) && (
                          <button
                            type="button"
                            onClick={() => setEvidenceSchedule(ms)}
                            title="Foto bukti"
                            className="p-1.5 rounded-md bg-purple-100 hover:bg-purple-200 text-purple-700 transition-colors"
                          >
                            <ImageIcon className="w-4 h-4" />
                          </button>
                        )}
                        {ms.displayStatus !== 'Completed' && (isAdmin || isMaintenanceAssignee(ms, user)) && (
                          <button
                            onClick={() => setCompleteTarget(ms)}
                            title="Tandai Selesai"
                            className="p-1.5 rounded-md bg-green-100 hover:bg-green-200 text-green-700 transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => setEditTarget(ms)}
                              title="Edit Jadwal"
                              className="p-1.5 rounded-md bg-blue-100 hover:bg-blue-200 text-blue-700 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(ms)}
                              title="Hapus Jadwal"
                              className="p-1.5 rounded-md bg-red-100 hover:bg-red-200 text-red-700 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {!isAdmin && ms.displayStatus !== 'Completed' && !isMaintenanceAssignee(ms, user) && (
                          <span className="text-xs text-gray-400 italic">Bukan tugas Anda</span>
                        )}
                        {ms.displayStatus === 'Completed' && !isAdmin && <span className="text-xs text-gray-400 italic">Selesai</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Jumlah baris */}
        <div className="px-4 py-2 border-t border-gray-100 bg-gray-50 rounded-b-xl">
          <p className="text-xs text-gray-400">
            Menampilkan {sorted.length} dari {maintenanceSchedules.length} jadwal
          </p>
        </div>
      </div>

      {/* ── Linimasa Mendatang ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-blue-600" />
          Timeline 30 Hari ke Depan
        </h2>
        <div className="space-y-2">
          {enriched
            .filter((ms) => ms.displayStatus !== 'Completed')
            .sort((a, b) => parseYMD(a.scheduled_date).getTime() - parseYMD(b.scheduled_date).getTime())
            .slice(0, 8)
            .map((ms) => {
              const diff = daysDiff(ms.scheduled_date);
              const isOvrd = diff < 0;
              const isToday = diff === 0;
              const isSoon = diff > 0 && diff <= 3;
              return (
                <div
                  key={ms.id}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border text-sm
                    ${isOvrd ? 'bg-red-50 border-red-200' : isToday ? 'bg-orange-50 border-orange-200' : isSoon ? 'bg-yellow-50 border-yellow-200' : 'bg-gray-50 border-gray-200'}`}
                >
                  {/* Blok tanggal */}
                  <div className={`text-center min-w-[44px] rounded-md px-1 py-0.5 text-xs font-bold
                    ${isOvrd ? 'bg-red-200 text-red-800' : isToday ? 'bg-orange-200 text-orange-800' : isSoon ? 'bg-yellow-200 text-yellow-800' : 'bg-gray-200 text-gray-700'}`}
                  >
                    {isOvrd ? `${Math.abs(diff)}d` : isToday ? 'HARI\nINI' : `${diff}d`}
                  </div>
                  {/* Konten */}
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-gray-900">{ms.asset?.name}</span>
                    <span className="text-gray-400 mx-2">·</span>
                    <span className="text-gray-600 text-xs truncate">{ms.notes}</span>
                  </div>
                  {/* Metadata */}
                  <div className="flex items-center gap-2 shrink-0">
                    {ms.priority && (
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PRIORITY_CLS[ms.priority]}`}>
                        {ms.priority}
                      </span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_CLS[ms.displayStatus]}`}>
                      {ms.displayStatus}
                    </span>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{fmtDate(ms.scheduled_date)}</span>
                  </div>
                </div>
              );
            })}
          {enriched.filter((ms) => ms.displayStatus !== 'Completed').length === 0 && (
            <p className="text-sm text-gray-400 text-center py-6">
              ✅ Tidak ada jadwal pemeliharaan yang tertunda.
            </p>
          )}
        </div>
      </div>

      {/* ── Dialog ── */}
      <ScheduleFormDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={handleAdd}
        title="Tambah Jadwal Pemeliharaan"
        assets={assets}
        technicians={technicians}
      />

      <ScheduleFormDialog
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        onSave={handleEdit}
        initialData={editTarget ? {
          asset_id: String(editTarget.asset_id),
          scheduled_date: editTarget.scheduled_date,
          notes: editTarget.notes,
          priority: editTarget.priority ?? 'Medium',
          assigned_to_user_id:
            editTarget.assigned_to_user_id != null ? String(editTarget.assigned_to_user_id) : '',
          assigned_to: editTarget.assigned_to ?? '',
        } : undefined}
        title="Edit Jadwal Pemeliharaan"
        assets={assets}
        technicians={technicians}
      />

      <CompleteDialog
        open={!!completeTarget}
        onClose={() => setCompleteTarget(null)}
        onConfirm={(notes, files) => (completeTarget ? handleComplete(completeTarget, notes, files) : Promise.resolve())}
        assetName={completeTarget?.asset_id
          ? (assets.find((a) => a.id === completeTarget.asset_id)?.name ?? '—')
          : '—'}
      />

      <EvidenceDialog
        open={!!evidenceSchedule}
        onClose={() => setEvidenceSchedule(null)}
        schedule={evidenceSchedule}
        isAdmin={isAdmin}
        canUpload={
          Boolean(evidenceSchedule && (isAdmin || isMaintenanceAssignee(evidenceSchedule, user)))
        }
      />

      <DeleteDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        assetName={deleteTarget?.asset_id
          ? (assets.find((a) => a.id === deleteTarget.asset_id)?.name ?? '—')
          : '—'}
      />
    </div>
  );
};
