import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, isValid, differenceInMinutes } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Format integer paise as INR currency string (e.g. ₹1,499 or ₹1,499.50)
 */
export function formatINR(paise: number, showDecimals = false): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

/**
 * Format integer paise for PDF exports (ASCII safe fallback when font lacks ₹ glyph)
 */
export function formatINRPlain(paise: number): string {
  const rupees = paise / 100;
  return `Rs. ${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(rupees)}`;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round((Number.isFinite(rupees) ? rupees : 0) * 100);
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

/**
 * Format ISO date string to DD/MM/YYYY
 */
export function formatDate(dateStr?: string | Date | null): string {
  if (!dateStr) return '—';
  try {
    const d = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    if (!isValid(d)) return '—';
    return format(d, 'dd/MM/yyyy');
  } catch {
    return '—';
  }
}

export function formatDateTime(dateStr?: string | Date | null): string {
  if (!dateStr) return '—';
  try {
    const d = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    if (!isValid(d)) return '—';
    return format(d, 'dd/MM/yyyy HH:mm');
  } catch {
    return '—';
  }
}

export function formatTime(dateStr?: string | Date | null): string {
  if (!dateStr) return '—';
  try {
    const d = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    if (!isValid(d)) return '—';
    return format(d, 'hh:mm a');
  } catch {
    return '—';
  }
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function formatDurationMinutes(startISO: string, endISO?: string): string {
  const s = parseISO(startISO);
  const e = endISO ? parseISO(endISO) : new Date();
  if (!isValid(s) || !isValid(e)) return '—';
  const mins = Math.max(0, differenceInMinutes(e, s));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function maskPhone(phone: string): string {
  const clean = phone.replace(/\s+/g, '');
  if (clean.includes('X') || clean.includes('*')) return clean;
  if (clean.length < 4) return 'XXXX';
  return `XXXXXX${clean.slice(-4)}`;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]): void {
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJSON(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');
}

export function statusColorClass(status: string): string {
  const s = status.toLowerCase();
  if (
    ['active', 'completed', 'paid', 'approved', 'converted', 'checked in', 'present', 'available', 'confirmed', 'attended', 'received', 'closed', 'paid recorded'].includes(s)
  ) {
    return 'bg-emerald-500/15 text-emerald-700 dark:text-[#7BDCA1] border-emerald-500/30';
  }
  if (
    ['pending', 'requested', 'scheduled', 'in progress', 'awaiting payment', 'partially paid', 'waitlisted', 'draft', 'submitted', 'trial scheduled', 'membership discussion', 'offer prepared', 'scheduled activation', 'reserved', 'near expiry', 'late', 'occupied', 'cleaning', 'partial shift', 'partially received', 'follow-up required', 'under review', 'pending approval', 'ordered manually', 'inspection pending', 'open'].includes(s)
  ) {
    return 'bg-amber-500/15 text-amber-800 dark:text-[#F6BD60] border-amber-500/30';
  }
  if (
    ['expired', 'cancelled', 'rejected', 'lost', 'overdue', 'void', 'absent', 'no-show', 'out of service', 'damaged', 'quarantined', 'maintenance', 'error', 'rework required', 'reversed'].includes(s)
  ) {
    return 'bg-rose-500/15 text-rose-700 dark:text-[#F87171] border-rose-500/30';
  }
  if (['frozen', 'checked out', 'rescheduled', 'transferred', 'info', 'contacted', 'archived', 'exhausted', 'trial completed'].includes(s)) {
    return 'bg-sky-500/15 text-sky-700 dark:text-[#71C9F4] border-sky-500/30';
  }
  return 'bg-secondary text-muted-foreground border-border';
}
