import type { SuperadminCommunicationNotice as Notice } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';

export { printSuperadminNoticesRoster } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesPrintUtils';

function quoteCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]|^[\u0000-\u0020]*[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}

/** Escapes HTML entities and neutralizes spreadsheet formula injection for Excel XML/HTML cells. */
export function escapeExcelCell(value: unknown): string {
  const raw = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return formulaSafe
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const HEADERS = ['Notice ID', 'Title', 'Category', 'Priority', 'Roles', 'Channels', 'Message', 'Status', 'Valid Till', 'Posted By', 'Posted Date'];

function noticeToRow(n: Notice): string[] {
  return [
    n.id,
    n.title,
    n.category || 'Operational Bulletin',
    n.priority || 'STANDARD',
    (n.targetRoles ?? ['ADMIN', 'MANAGER']).join(', '),
    (n.deliveryChannels ?? ['IN_APP']).join(', '),
    n.message,
    n.status,
    n.validTill,
    n.postedByName || 'SuperAdmin',
    n.postedDate || '—',
  ];
}

/** Builds RFC-4180 compliant CSV string for Platform Notices with UTF-8 BOM. */
export function buildSuperadminNoticesCsv(notices: readonly Notice[]): string {
  const rows = [
    HEADERS.map(quoteCsvCell).join(','),
    ...notices.map((n) => noticeToRow(n).map(quoteCsvCell).join(',')),
  ];
  return `\uFEFF${rows.join('\r\n')}`;
}

/** Downloads notices CSV file in browser. */
export function downloadSuperadminNoticesCsv(notices: readonly Notice[], filename = `platform_notices_${new Date().toISOString().slice(0, 10)}.csv`): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([buildSuperadminNoticesCsv(notices)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Builds an HTML/XML Excel spreadsheet from notice records. */
export function buildSuperadminNoticesExcel(notices: readonly Notice[]): string {
  const rows = notices.map(noticeToRow);
  return `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        th { background-color: #0284c7; color: #ffffff; font-weight: bold; padding: 8px; border: 1px solid #0369a1; text-align: left; }
        td { padding: 6px; border: 1px solid #cbd5e1; }
        tr:nth-child(even) { background-color: #f0f9ff; }
      </style>
    </head>
    <body>
      <table>
        <thead><tr>${HEADERS.map((h) => `<th scope="col">${escapeExcelCell(h)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </body>
    </html>
  `.trim();
}

/** Downloads Excel (.xls) spreadsheet file for notices. */
export function downloadSuperadminNoticesExcel(notices: readonly Notice[], filename = `platform_notices_${new Date().toISOString().slice(0, 10)}.xls`): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([buildSuperadminNoticesExcel(notices)], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
