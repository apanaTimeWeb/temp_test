'use client';

import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import { toast } from 'sonner';

const DEFAULT_COUNTRY_CODE = '91';
const LOCAL_PHONE_LEN = 10;
const LEADING_ZERO_LEN = 11;

export function formatFinesLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeFinesPhone(rawPhone: string | null | undefined): string | null {
  let digits = (rawPhone || '').replace(/\D/g, '');
  if (digits.length === LEADING_ZERO_LEN && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length < LOCAL_PHONE_LEN) return null;
  return digits.length === LOCAL_PHONE_LEN ? `${DEFAULT_COUNTRY_CODE}${digits}` : digits;
}

export function escapeFinesCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const isFiniteNumber = typeof val === 'number' && Number.isFinite(val);
  const safe = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerCsvDownload(filename: string, content: string): void {
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename, hidden: true });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportReceiptsLedgerCsv(rows: ManagerReceiptRecord[], timeHorizonLabel: string): void {
  const headers = ['Transaction ID', 'Receipt Number', 'Member', 'Plan', 'Late Fee', 'Amount', 'Mode', 'Date', 'Collected By', 'Status']
    .map(escapeFinesCsvCell)
    .join(',');
  const csvRows = rows
    .map((r) => [r.txnId, r.receiptNumber, r.member, r.plan, r.lateFee, r.amount, r.mode, r.date, r.collectedBy, r.status].map(escapeFinesCsvCell).join(','))
    .join('\r\n');
  const safeScope = timeHorizonLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerCsvDownload(`receipts_ledger_${safeScope}_${formatFinesLocalIsoDate()}.csv`, `${headers}\r\n${csvRows}`);
  toast.success('Receipts exported to CSV successfully', { id: 'fines-export-receipts' });
}

export function exportPendingFinesCsv(
  rows: Array<{ id: string; member: string; type: string; amount: number; date: string; status: string }>,
  activeTab: string,
  timeHorizonLabel: string,
): void {
  const headers = ['Fine ID', 'Member', 'Type', 'Amount', 'Date', 'Status'].map(escapeFinesCsvCell).join(',');
  const csvRows = rows.map((f) => [f.id, f.member, f.type, f.amount, f.date, f.status].map(escapeFinesCsvCell).join(',')).join('\r\n');
  const safeScope = timeHorizonLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerCsvDownload(`fines_${activeTab}_${safeScope}_${formatFinesLocalIsoDate()}.csv`, `${headers}\r\n${csvRows}`);
  toast.success(`Fines (${activeTab}) exported to CSV successfully`, { id: 'fines-export-pending' });
}

export function exportPaymentHistoryCsv(
  rows: Array<{ receipt?: string; member: string; type: string; amount: number; mode: string; date: string; collectedBy: string }>,
  timeHorizonLabel: string,
): void {
  const headers = ['Receipt', 'Member', 'Fine Type', 'Amount', 'Payment Mode', 'Date Time', 'Collected By'].map(escapeFinesCsvCell).join(',');
  const csvRows = rows.map((h) => [h.receipt || '', h.member, h.type, h.amount, h.mode, h.date, h.collectedBy].map(escapeFinesCsvCell).join(',')).join('\r\n');
  const safeScope = timeHorizonLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerCsvDownload(`payment_history_${safeScope}_${formatFinesLocalIsoDate()}.csv`, `${headers}\r\n${csvRows}`);
  toast.success('Payment history exported to CSV successfully', { id: 'fines-export-history' });
}

export function shareReceiptViaWhatsApp(r: ManagerReceiptRecord, formatCurrency: (n: number) => string): boolean {
  const targetPhone = normalizeFinesPhone(r.phone);
  if (!targetPhone) {
    toast.error('Valid 10-digit phone number required for WhatsApp.', { id: 'fines-share-whatsapp-invalid' });
    return false;
  }
  const text = encodeURIComponent(`Hello ${r.member}, your Library fee receipt #${r.receiptNumber} (${r.plan}) of ${formatCurrency(r.amount)} is confirmed. Txn ID: ${r.txnId}.`);
  const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
  if (popup) popup.opener = null;
  toast.success(`WhatsApp receipt link opened for ${r.member}`, { id: 'fines-share-whatsapp' });
  return true;
}

export function shareReceiptViaEmail(r: ManagerReceiptRecord, formatCurrency: (n: number) => string): boolean {
  const email = (r.email || '').trim();
  if (!email || !email.includes('@')) {
    toast.error('Valid email address required for receipt sharing.', { id: 'fines-share-email-invalid' });
    return false;
  }
  const subject = encodeURIComponent(`Library Receipt #${r.receiptNumber} - ${r.plan}`);
  const body = encodeURIComponent(
    `Dear ${r.member},\n\nHere is your receipt for ${r.plan}.\nReceipt No: ${r.receiptNumber}\nTxn ID: ${r.txnId}\nAmount: ${formatCurrency(r.amount)}\nLate Fee: ${formatCurrency(r.lateFee)}\nStatus: ${r.status}\nDate: ${r.date}\n\nThank you,\nLibrary Management`,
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
  const body = encodeURIComponent(`Library receipt #${r.receiptNumber} confirmed. Txn ID: ${r.txnId}.`);
  window.location.href = `sms:+${targetPhone}?body=${body}`;
  toast.success(`SMS draft opened for ${r.member}`, { id: 'fines-share-sms' });
  return true;
}
