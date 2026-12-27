import type { AdminBlacklistRecord } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import { format, isValid, parseISO } from 'date-fns';
import { enIN, hi } from 'date-fns/locale';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

/** Safe date-only formatting for the displayed blacklist history. */
export function formatAdminBlacklistDate(value: string | undefined, locale: string): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '—';
  const parsed = parseISO(value);
  if (!isValid(parsed) || format(parsed, 'yyyy-MM-dd') !== value) return '—';
  return format(parsed, 'd MMM yyyy', { locale: locale.toLowerCase().startsWith('hi') ? hi : enIN });
}

export function escapeBlacklistHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function escapeBlacklistExcelCell(value: unknown): string {
  const text = String(value ?? '');
  const safe = /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return escapeBlacklistHtml(safe);
}

function escapeBlacklistCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function exportBlacklistCsv(records: readonly AdminBlacklistRecord[], filename: string, includeBranch = false): void {
  const headers = includeBranch
    ? ['Record ID', 'Student Name', 'Phone', 'Reason', 'Blacklisted By', 'Incident Date', 'Previous Seat', 'Branch', 'Status']
    : ['Record ID', 'Member Name', 'Phone', 'Reason', 'Blacklisted By', 'Date', 'Previous Seat', 'Status'];

  const rows = records.map((r) => {
    const base = [
      r.id,
      r.name || '',
      r.phone || '',
      r.reason || '',
      r.blacklistedBy || '—',
      r.blacklistedOn || '',
      r.previousSeat || '',
    ];
    if (includeBranch) base.push(r.branch || '—');
    base.push(r.status || 'Blacklisted');
    return base.map(escapeBlacklistCsvCell);
  });

  const csvContent = '\uFEFF' + [headers.map(escapeBlacklistCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(`Exported ${records.length} blacklist records to CSV`, { id: 'admin-blacklist-export-csv' });
}

export function exportBlacklistExcel(records: readonly AdminBlacklistRecord[], filename: string, includeBranch = false): void {
  const headers = includeBranch
    ? ['Record ID', 'Student Name', 'Phone', 'Reason', 'Blacklisted By', 'Incident Date', 'Previous Seat', 'Branch', 'Status']
    : ['Record ID', 'Student Name', 'Phone', 'Reason', 'Blacklisted By', 'Date', 'Previous Seat', 'Status'];

  const rows = records.map((r) => {
    const base = [r.id, r.name, r.phone || '—', r.reason, r.blacklistedBy || '—', r.blacklistedOn || '—', r.previousSeat || '—'];
    if (includeBranch) base.push(r.branch || '—');
    base.push(r.status || 'Blacklisted');
    return base;
  });

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        th { background-color: #881337; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #9f1239; text-align: left; }
        td { padding: 8px; border: 1px solid #cbd5e1; } tr:nth-child(even) { background-color: #fff1f2; }
      </style>
    </head>
    <body><table>
      <thead><tr>${headers.map((h) => `<th>${escapeBlacklistExcelCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeBlacklistExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></body></html>
  `.trim();
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(`Exported ${records.length} blacklist records to Excel (.xls)`, { id: 'admin-blacklist-export-excel' });
}

export function openBlacklistWhatsAppNotice(record: AdminBlacklistRecord, opts?: { title?: string; body?: string; scopeAll?: string; scopeBranchFallback?: string; missingPhone?: string }): boolean {
  const phone = (record.phone || '').replace(/\D/g, '');
  if (phone.length < 10) { toast.error(opts?.missingPhone ?? 'Valid phone number is required to send a WhatsApp notice.', { id: 'admin-blacklist-wa-missing-phone' }); return false; }
  const cleanPhone = phone.length === 10 ? `91${phone}` : phone;
  const isNetwork = record.banScope === 'NETWORK_WIDE' || !record.banScope;
  const scopeText = isNetwork ? (opts?.scopeAll ?? 'All Branches (Network-Wide)') : (record.branch || opts?.scopeBranchFallback || 'Branch');
  const defaultBody = `Dear ${record.name},\nYou are hereby notified that due to disciplinary policy violations you have been blacklisted and expelled with immediate effect.\n\n• Reason: ${record.reason}\n• Ban Scope: ${scopeText}\n• Seat Allocation: Vacated immediately\n• Biometric Access: Blocked\n\nUnauthorized entry will be treated as a policy violation. Contact the central administration office for any formal appeal.\n- Chief Security Administrator`;
  const message = `*${opts?.title ?? 'OFFICIAL EXPULSION & BLACKLIST NOTICE'}*\n\n${opts?.body ?? defaultBody}`;
  const popup = window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  if (popup) popup.opener = null;
  recordAdminManualWhatsappDispatch({
    recipientPhone: cleanPhone,
    messageContent: message,
    messageType: 'blacklist_notice',
    branchId: record.branchId,
  });
  return true;
}
