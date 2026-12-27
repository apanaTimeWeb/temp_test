import type { ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';

const LOCAL_PHONE_LEN = 10;
const LEADING_ZERO_LEN = 11;

export function normalizeWhatsAppDigits(rawPhone: string | null | undefined, defaultCountryCode?: string): string | null {
  let clean = (rawPhone || '').replace(/\D/g, '');
  if (clean.length === LEADING_ZERO_LEN && clean.startsWith('0')) {
    clean = clean.slice(1);
  }
  if (clean.length < LOCAL_PHONE_LEN) return null;
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  return clean.length === LOCAL_PHONE_LEN && cc ? `${cc}${clean}` : clean;
}

export function formatAutoSuspendLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function escapeAutoSuspendCsvCell(value: unknown): string {
  const s = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safe = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Export filtered suspended students to a sanitized CSV download. */
export function exportAutoSuspendCsv(rows: SuspendedStudent[]): void {
  const headers = ['Student Name', 'Smart ID', 'Seat', 'Shift', 'Days Overdue', 'Suspended Since'].map(escapeAutoSuspendCsvCell).join(',');
  const csvRows = rows
    .map((s) => [s.studentName, s.smartId, s.seat, s.shift, s.daysOverdue, s.suspendedSince].map(escapeAutoSuspendCsvCell).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${headers}\r\n${csvRows}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: `suspended_students_${formatAutoSuspendLocalIsoDate(new Date())}.csv`,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface BulkWhatsAppResult {
  opened: boolean;
  openedCount?: number;
  blockedCount?: number;
  reachableCount?: number;
  skippedNoPhone: number;
  studentName?: string;
}

/**
 * Opens WhatsApp Web reminder drafts for all filtered students with valid phone numbers,
 * accurately reporting opened, popup-blocked, and skipped counts.
 */
export function dispatchBulkSuspendedWhatsApp(
  rows: SuspendedStudent[],
  buildMessage: (student: SuspendedStudent) => string,
): BulkWhatsAppResult {
  const reachable = rows
    .map((student) => ({ student, phone: normalizeWhatsAppDigits(student.phone) }))
    .filter((entry): entry is { student: SuspendedStudent; phone: string } => Boolean(entry.phone));
  const skippedNoPhone = rows.length - reachable.length;
  if (reachable.length === 0) {
    return { opened: false, skippedNoPhone };
  }
  let openedCount = 0;
  let blockedCount = 0;
  for (const entry of reachable) {
    const rawMsg = buildMessage(entry.student);
    const msg = encodeURIComponent(rawMsg);
    const popup = window.open(`https://wa.me/${entry.phone}?text=${msg}`, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.opener = null;
      openedCount += 1;
      recordManualWhatsappDispatch({
        recipientPhone: entry.phone,
        messageContent: rawMsg,
        messageType: 'fee_reminder',
      });
    } else {
      blockedCount += 1;
    }
  }
  return {
    opened: openedCount > 0,
    openedCount,
    blockedCount,
    reachableCount: reachable.length,
    skippedNoPhone,
    studentName: reachable[0].student.studentName,
  };
}
