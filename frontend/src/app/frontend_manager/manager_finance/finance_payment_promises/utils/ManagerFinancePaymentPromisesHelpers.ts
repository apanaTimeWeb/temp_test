import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { sanitizeManagerPaymentPromisesCsvCell } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesCsv';

export interface PromiseWhatsAppLaunchResult {
  ok: boolean;
  reason?: 'missing_phone' | 'invalid_phone' | 'popup_blocked';
}

export interface BulkPromiseWhatsAppResult {
  opened: boolean;
  firstStudent?: string;
  validCount: number;
  skippedCount: number;
  reason?: 'none_valid' | 'popup_blocked';
}

export function formatPromiseInr(amountInMajor: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amountInMajor);
}

export function getPromiseMajorUnits(promisedAmount: number): number {
  return promisedAmount >= 1000 ? Math.round(promisedAmount / 100) : promisedAmount;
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
      sanitizeManagerPaymentPromisesCsvCell(String(getPromiseMajorUnits(p.promisedAmount))),
      sanitizeManagerPaymentPromisesCsvCell(p.expectedDate),
      sanitizeManagerPaymentPromisesCsvCell(String(p.daysUntilDue)),
      sanitizeManagerPaymentPromisesCsvCell(p.status),
      sanitizeManagerPaymentPromisesCsvCell(String(p.timesChanged)),
      sanitizeManagerPaymentPromisesCsvCell(p.fulfilledDate || '—'),
      sanitizeManagerPaymentPromisesCsvCell(p.remarks || ''),
    ].join(','));
  }
  const blob = new Blob([`\uFEFF${csvLines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `manager_payment_promises_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function normalizeWhatsAppPhone(rawPhone?: string): { digits: string } | { reason: 'missing_phone' | 'invalid_phone' } {
  const trimmed = (rawPhone ?? '').trim();
  if (!trimmed) return { reason: 'missing_phone' };
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < 10 || digits.length > 15) return { reason: 'invalid_phone' };
  return { digits: digits.length === 10 ? `91${digits}` : digits };
}

export function openPromiseWhatsAppReminder(
  promise: ManagerFinancePaymentPromisesPaymentPromiseSample,
): PromiseWhatsAppLaunchResult {
  const normalized = normalizeWhatsAppPhone(promise.phone);
  if ('reason' in normalized) return { ok: false, reason: normalized.reason };
  const formattedAmt = formatPromiseInr(getPromiseMajorUnits(promise.promisedAmount));
  const msg = encodeURIComponent(
    `Hello ${promise.studentName}, gentle reminder from Library regarding your committed fee payment of ${formattedAmt} due on ${promise.expectedDate}. Please clear dues to maintain seat access. Thank you!`,
  );
  const popup = window.open(`https://wa.me/${normalized.digits}?text=${msg}`, '_blank', 'noopener,noreferrer');
  if (!popup) return { ok: false, reason: 'popup_blocked' };
  popup.opener = null;
  return { ok: true };
}

/**
 * Opens WhatsApp for the first due promise with a valid phone number.
 * Browsers block multi-popup loops; remaining recipients must be contacted via server queue or individually.
 */
export function dispatchBulkPromiseWhatsApp(
  promises: ManagerFinancePaymentPromisesPaymentPromiseSample[],
): BulkPromiseWhatsAppResult {
  const validPromises = promises.filter((p) => !('reason' in normalizeWhatsAppPhone(p.phone)));
  const skippedCount = promises.length - validPromises.length;
  if (validPromises.length === 0) return { opened: false, validCount: 0, skippedCount, reason: 'none_valid' };
  const first = validPromises[0];
  const launched = openPromiseWhatsAppReminder(first);
  if (!launched.ok) {
    return { opened: false, firstStudent: first.studentName, validCount: validPromises.length, skippedCount, reason: 'popup_blocked' };
  }
  return { opened: true, firstStudent: first.studentName, validCount: validPromises.length, skippedCount };
}
