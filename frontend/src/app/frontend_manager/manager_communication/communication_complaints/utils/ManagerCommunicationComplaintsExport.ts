// RESPONSIBILITY: Formula-safe CSV and XSS-safe HTML/Excel exports for manager complaints.

import type { ManagerCommunicationComplaintsComplaint } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { maskComplaintPhone } from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers';

export function formatComplaintLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function escapeComplaintCsvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[\u0000-\u0020]*[=+\-@]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

export function escapeComplaintHtmlCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[\u0000-\u0020]*[=+\-@]/.test(str)) str = `'${str}`;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportComplaintsToCsv(complaints: ManagerCommunicationComplaintsComplaint[]): void {
  const headers = ['ID', 'Title', 'Student', 'Description', 'Status', 'Date', 'Resolved By']
    .map(escapeComplaintCsvCell)
    .join(',');
  const rows = complaints
    .map((c) =>
      [c.id, c.title, c.student || 'Anonymous', c.description, c.status, c.date, c.resolvedBy || '']
        .map(escapeComplaintCsvCell)
        .join(','),
    )
    .join('\r\n');
  const blob = new Blob([`\uFEFF${headers}\r\n${rows}`], { type: 'text/csv;charset=utf-8' });
  triggerBlobDownload(blob, `complaints_${formatComplaintLocalIsoDate(new Date())}.csv`);
}

export function exportComplaintsToExcel(complaints: ManagerCommunicationComplaintsComplaint[]): void {
  const headers = ['ID', 'Title', 'Student', 'Phone', 'Description', 'Location/Seat', 'Status', 'Date', 'Resolved By'];
  const rows = complaints.map((c) => [
    c.id,
    c.title,
    c.student || 'Anonymous',
    maskComplaintPhone(c.phone) || '—',
    c.description,
    c.seatTag || '',
    c.status,
    c.date,
    c.resolvedBy || '—',
  ]);
  const headHtml = headers.map((h) => `<th>${escapeComplaintHtmlCell(h)}</th>`).join('');
  const bodyHtml = rows
    .map((r) => `<tr>${r.map((cell) => `<td>${escapeComplaintHtmlCell(cell)}</td>`).join('')}</tr>`)
    .join('');
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta http-equiv="content-type" content="text/html; charset=UTF-8"/></head><body><table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  triggerBlobDownload(blob, `complaints_${formatComplaintLocalIsoDate(new Date())}.xls`);
}
