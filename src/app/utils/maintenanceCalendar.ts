import type { MaintenanceSchedule } from '../types';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Tanggal kalender lokal YYYY-MM-DD (selaras dengan input type="date"). */
export function todayYMD(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad2(n.getMonth() + 1)}-${pad2(n.getDate())}`;
}

/**
 * Parse YYYY-MM-DD sebagai tanggal lokal (bukan UTC midnight),
 * supaya tidak bergeser seperti `new Date('2026-04-24')` di beberapa zona waktu.
 */
export function parseYMD(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!m) return new Date(dateStr);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Status efektif: Completed dari DB; jadwal lewat → Overdue; selain itu Pending. */
export function effectiveStatus(
  ms: Pick<MaintenanceSchedule, 'status' | 'scheduled_date'>
): MaintenanceSchedule['status'] {
  if (ms.status === 'Completed') return 'Completed';
  if (ms.scheduled_date < todayYMD()) return 'Overdue';
  return 'Pending';
}

export function formatMaintenanceDate(dateStr: string): string {
  return parseYMD(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}
