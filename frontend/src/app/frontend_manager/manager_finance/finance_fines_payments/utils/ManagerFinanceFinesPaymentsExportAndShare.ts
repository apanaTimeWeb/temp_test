'use client';

import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import { getCurrentUser } from '@/lib/auth';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { toast } from '@/lib/toast';

function resolveManagerOrgLabel(): string {
  const user = getCurrentUser('manager');
  const lib = user?.libraryName?.trim();
  const branch = user?.branchName?.trim();
  if (lib && branch && lib.toLowerCase() !== branch.toLowerCase()) return `${lib} (${branch})`;
  return lib || branch || 'Library';
}

const LOCAL_PHONE_LEN = 10;
const LEADING_ZERO_LEN = 11;

export function formatFinesLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatFinesCsvMajorAmount(minorAmount: number): string {
  if (!Number.isFinite(minorAmount)) return '0.00';
  return (minorAmount / 100).toFixed(2);
}

export function normalizeFinesPhone(rawPhone: string | null | undefined, defaultCountryCode?: string): string | null {
  let digits = (rawPhone || '').replace(/\D/g, '');
  if (digits.length === LEADING_ZERO_LEN && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < LOCAL_PHONE_LEN) return null;
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  return digits.length === LOCAL_PHONE_LEN && cc ? `${cc}${digits}` : digits;
}

export function escapeFinesCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const isFiniteNumber = typeof val === 'number' && Number.isFinite(val);
  const safe = !isFiniteNumber && /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function triggerFinesCsvDownload(filename: string, content: string): void {
  const bomContent = content.startsWith('\uFEFF') ? content : `\uFEFF${content}`;
  const blob = new Blob([bomContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename, hidden: true });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportReceiptsLedgerCsv(rows: ManagerReceiptRecord[], timeHorizonLabel: string): void {
  const headers = ['Transaction ID', 'Receipt Number', 'Member', 'Plan', 'Late Fee (INR)', 'Total Amount Incl. Late Fee (INR)', 'Mode', 'Date', 'Collected By', 'Status']
    .map(escapeFinesCsvCell)
    .join(',');
  const csvRows = rows
    .map((r) => [
      r.txnId, r.receiptNumber, r.member, r.plan,
      formatFinesCsvMajorAmount(r.lateFee), formatFinesCsvMajorAmount(r.amount),
      r.mode, r.date, r.collectedBy, r.status,
    ].map(escapeFinesCsvCell).join(','))
    .join('\r\n');
  const safeScope = timeHorizonLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerFinesCsvDownload(`receipts_ledger_${safeScope}_${formatFinesLocalIsoDate()}.csv`, `${headers}\r\n${csvRows}`);
  toast.success('Receipts exported to CSV successfully', { id: 'fines-export-receipts' });
}

export function exportPaymentHistoryCsv(
  rows: Array<{ receipt?: string; member: string; type: string; amount: number; mode: string; date: string; collectedBy: string }>,
  timeHorizonLabel: string,
): void {
  const headers = ['Receipt', 'Member', 'Fine Type', 'Amount (INR)', 'Payment Mode', 'Date Time', 'Collected By'].map(escapeFinesCsvCell).join(',');
  const csvRows = rows
    .map((h) => [h.receipt || '', h.member, h.type, formatFinesCsvMajorAmount(h.amount), h.mode, h.date, h.collectedBy].map(escapeFinesCsvCell).join(','))
    .join('\r\n');
  const safeScope = timeHorizonLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerFinesCsvDownload(`payment_history_${safeScope}_${formatFinesLocalIsoDate()}.csv`, `${headers}\r\n${csvRows}`);
  toast.success('Payment history exported to CSV successfully', { id: 'fines-export-history' });
}

export function shareReceiptViaWhatsApp(r: ManagerReceiptRecord, formatCurrency: (n: number) => string): boolean {
  const targetPhone = normalizeFinesPhone(r.phone);
  if (!targetPhone) {
    toast.error('Valid 10-digit phone number required for WhatsApp.', { id: 'fines-share-whatsapp-invalid' });
    return false;
  }
  const orgLabel = resolveManagerOrgLabel();
  const baseAmt = Math.max(0, r.amount - (r.lateFee || 0));
  const lateNote = r.lateFee > 0 ? ` (Base: ${formatCurrency(baseAmt)}, Late Fee: ${formatCurrency(r.lateFee)})` : '';
  const rawText = `Hello ${r.member}, your ${orgLabel} fee receipt #${r.receiptNumber} (${r.plan}) — Total Paid: ${formatCurrency(r.amount)}${lateNote}. Mode: ${r.mode}. Date: ${r.date}. Txn ID: ${r.txnId}.`;
  const text = encodeURIComponent(rawText);
  const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
  if (!popup) {
    toast.error('Popup blocked. Please allow popups for WhatsApp.', { id: 'fines-share-whatsapp-blocked' });
    return false;
  }
  popup.opener = null;
  recordManualWhatsappDispatch({
    recipientPhone: targetPhone,
    messageContent: rawText,
    messageType: 'receipt',
  });
  toast.success(`WhatsApp receipt link opened for ${r.member}`, { id: 'fines-share-whatsapp' });
  return true;
}

export function shareReceiptViaEmail(r: ManagerReceiptRecord, formatCurrency: (n: number) => string): boolean {
  const email = (r.email || '').trim();
  if (!email || !email.includes('@')) {
    toast.error('Valid email address required for receipt sharing.', { id: 'fines-share-email-invalid' });
    return false;
  }
  const orgLabel = resolveManagerOrgLabel();
  const subject = encodeURIComponent(`${orgLabel} Receipt #${r.receiptNumber} - ${r.plan}`);
  const baseAmt = Math.max(0, r.amount - (r.lateFee || 0));
  const body = encodeURIComponent(
    `Dear ${r.member},\n\nHere is your receipt for ${r.plan}.\nReceipt No: ${r.receiptNumber}\nTxn ID: ${r.txnId}\nBase Fee: ${formatCurrency(baseAmt)}\nLate Fee: ${formatCurrency(r.lateFee)}\nTotal Paid (Incl. Late Fee): ${formatCurrency(r.amount)}\nMode: ${r.mode}\nStatus: ${r.status}\nDate: ${r.date}\n\nThank you,\n${orgLabel}`,
  );
  window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
  toast.success(`Email draft opened for ${email}`, { id: 'fines-share-email' });
  return true;
}

export function shareReceiptViaSms(r: ManagerReceiptRecord): boolean {
  const targetPhone = normalizeFinesPhone(r.phone);
  if (!targetPhone) {
    toast.error('Valid 10-digit phone number required for SMS draft.', { id: 'fines-share-sms-invalid' });
    return false;
  }
  const orgLabel = resolveManagerOrgLabel();
  const body = encodeURIComponent(`${orgLabel} receipt #${r.receiptNumber} confirmed. Txn ID: ${r.txnId}.`);
  window.location.href = `sms:+${targetPhone}?body=${body}`;
  toast.success(`SMS draft opened for ${r.member}`, { id: 'fines-share-sms' });
  return true;
}
