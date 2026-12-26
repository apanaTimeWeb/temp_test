/** Safely serializes untrusted CSV values for spreadsheet consumers. */
export function sanitizeManagerRenewalsCsvCell(value: unknown): string {
  const text = String(value ?? '');
  // A leading apostrophe prevents spreadsheet formula evaluation, including when
  // a formula marker is preceded by whitespace, control characters, or a BOM.
  const safe = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function formatRenewalsLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Triggers download of server-authorized, plan-gated CSV returned by GET /export-csv. */
export function downloadServerRenewalsCsv(filename: string, csvContent: string): void {
  const content = csvContent.startsWith('\uFEFF') ? csvContent : `\uFEFF${csvContent}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const anchor = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: filename || `manager_renewals_${formatRenewalsLocalIsoDate()}.csv`,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(anchor.href);
}

/** Formats minor-unit dues as major INR decimal string before CSV serialization. */
export function formatRenewalsCsvMajorAmount(minorAmount: number): string {
  if (!Number.isFinite(minorAmount)) return '0.00';
  return (minorAmount / 100).toFixed(2);
}

export function exportManagerRenewalsCsv(
  records: Array<{ studentName: string; smartId: string; shift: string; plan: string; expiryDate: string; daysLeft: number; lastPaymentDate: string; due: number }>,
  filter: string
): void {
  const headers = ['Student Name', 'Smart ID', 'Shift', 'Plan', 'Expiry Date', 'Days Left', 'Last Payment', 'Due (INR)'];
  const rows = records.map((r) => [
    sanitizeManagerRenewalsCsvCell(r.studentName),
    sanitizeManagerRenewalsCsvCell(r.smartId),
    sanitizeManagerRenewalsCsvCell(r.shift),
    sanitizeManagerRenewalsCsvCell(r.plan),
    sanitizeManagerRenewalsCsvCell(r.expiryDate),
    sanitizeManagerRenewalsCsvCell(r.daysLeft),
    sanitizeManagerRenewalsCsvCell(r.lastPaymentDate),
    sanitizeManagerRenewalsCsvCell(formatRenewalsCsvMajorAmount(r.due)),
  ]);
  downloadServerRenewalsCsv(
    `manager_renewals_${filter}_${formatRenewalsLocalIsoDate()}.csv`,
    [headers.join(','), ...rows.map((row) => row.join(','))].join('\n'),
  );
}
