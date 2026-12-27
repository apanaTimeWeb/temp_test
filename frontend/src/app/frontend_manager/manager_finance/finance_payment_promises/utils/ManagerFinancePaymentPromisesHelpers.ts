import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { sanitizeManagerPaymentPromisesCsvCell } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesCsv';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';

export interface PromiseWhatsAppLaunchResult { ok: boolean; reason?: 'missing_phone' | 'invalid_phone' | 'popup_blocked'; }

export interface BulkPromiseWhatsAppResult { opened: boolean; firstStudent?: string; validCount: number; skippedCount: number; reason?: 'none_valid' | 'popup_blocked'; }

/** Exact major-unit INR formatter preserving paise without rounding. */
export function formatPromiseInr(amountInMajor: number): string {
  if (!Number.isFinite(amountInMajor)) return '—';
  const hasFraction = Math.abs(amountInMajor % 1) > Number.EPSILON;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: hasFraction ? 2 : 0, maximumFractionDigits: 2 }).format(amountInMajor);
}

/** Converts integer minor units (paise) to exact major INR units without any threshold heuristic. */
export function promiseMinorToMajor(promisedAmountMinor: number): number {
  if (!Number.isFinite(promisedAmountMinor)) return 0;
  return promisedAmountMinor / 100;
}

/** Converts integer minor units (paise) to clean decimal string for inputs/CSV/deep-links. */
export function parsePromiseMajorToMinor(raw: string): number {
  const cleaned = raw.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return 0;
  const [whole, frac = ''] = cleaned.split('.');
  const minor = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  return minor > BigInt(Number.MAX_SAFE_INTEGER) ? 0 : Number(minor);
}

export function formatPromiseMinorDecimal(promisedAmountMinor: number): string {
  const major = promiseMinorToMajor(promisedAmountMinor);
  return promisedAmountMinor % 100 === 0 ? String(major) : major.toFixed(2);
}

export function downloadServerPromisesCsv(filename: string, csvContent: string): void {
  const content = csvContent.startsWith('\uFEFF') ? csvContent : `\uFEFF${csvContent}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename || `manager_payment_promises_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPaymentPromisesCsv(rows: ManagerFinancePaymentPromisesPaymentPromiseSample[]): void {
  const headers = [
    'Student Name', 'Smart ID', 'Phone', 'Promised Amount (INR)', 'Expected Date',
    'Days Until Due', 'Status', 'Times Changed', 'Fulfilled Date', 'Remarks',
  ];
  const csvLines = [headers.join(',')];
  for (const p of rows) {
    csvLines.push([
      sanitizeManagerPaymentPromisesCsvCell(p.studentName),
      sanitizeManagerPaymentPromisesCsvCell(p.smartId),
      sanitizeManagerPaymentPromisesCsvCell(p.phone),
      sanitizeManagerPaymentPromisesCsvCell(promiseMinorToMajor(p.promisedAmount).toFixed(2)),
      sanitizeManagerPaymentPromisesCsvCell(p.expectedDate),
      sanitizeManagerPaymentPromisesCsvCell(String(p.daysUntilDue)),
      sanitizeManagerPaymentPromisesCsvCell(p.status),
      sanitizeManagerPaymentPromisesCsvCell(String(p.timesChanged)),
      sanitizeManagerPaymentPromisesCsvCell(p.fulfilledDate || '—'),
      sanitizeManagerPaymentPromisesCsvCell(p.remarks || ''),
    ].join(','));
  }
  downloadServerPromisesCsv(`manager_payment_promises_${Date.now()}.csv`, csvLines.join('\n'));
}

function normalizeWhatsAppPhone(
  rawPhone?: string,
  defaultCountryCode?: string,
): { digits: string } | { reason: 'missing_phone' | 'invalid_phone' } {
  const trimmed = (rawPhone ?? '').trim();
  if (!trimmed) return { reason: 'missing_phone' };
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < 10 || digits.length > 15) return { reason: 'invalid_phone' };
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  return { digits: digits.length === 10 && cc ? `${cc}${digits}` : digits };
}

export function openPromiseWhatsAppReminder(
  promise: ManagerFinancePaymentPromisesPaymentPromiseSample,
  defaultCountryCode?: string,
): PromiseWhatsAppLaunchResult {
  const normalized = normalizeWhatsAppPhone(promise.phone, defaultCountryCode);
  if ('reason' in normalized) return { ok: false, reason: normalized.reason };
  const formattedAmt = formatPromiseInr(promiseMinorToMajor(promise.promisedAmount));
  const rawMsg = `Hello ${promise.studentName}, gentle reminder from Library regarding your committed fee payment of ${formattedAmt} due on ${promise.expectedDate}. Please clear dues to maintain seat access. Thank you!`;
  const msg = encodeURIComponent(rawMsg);
  const popup = window.open(`https://wa.me/${normalized.digits}?text=${msg}`, '_blank', 'noopener,noreferrer');
  if (!popup) return { ok: false, reason: 'popup_blocked' };
  popup.opener = null;
  recordManualWhatsappDispatch({
    recipientPhone: normalized.digits,
    messageContent: rawMsg,
    messageType: 'ptp',
  });
  return { ok: true };
}

/**
 * Opens WhatsApp for the first due promise with a valid phone number.
 * Browsers block multi-popup loops; remaining recipients must be contacted sequentially or via server queue.
 */
export function dispatchBulkPromiseWhatsApp(
  promises: ManagerFinancePaymentPromisesPaymentPromiseSample[],
  defaultCountryCode?: string,
): BulkPromiseWhatsAppResult {
  const validPromises = promises.filter((p) => !('reason' in normalizeWhatsAppPhone(p.phone, defaultCountryCode)));
  const skippedCount = promises.length - validPromises.length;
  if (validPromises.length === 0) return { opened: false, validCount: 0, skippedCount, reason: 'none_valid' };
  const first = validPromises[0];
  const launched = openPromiseWhatsAppReminder(first, defaultCountryCode);
  if (!launched.ok) {
    return { opened: false, firstStudent: first.studentName, validCount: validPromises.length, skippedCount, reason: 'popup_blocked' };
  }
  return { opened: true, firstStudent: first.studentName, validCount: validPromises.length, skippedCount };
}
