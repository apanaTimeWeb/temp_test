// RESPONSIBILITY: Formula-safe CSV serialization and browser download helper for security_threats.
// FLOW: useSuperadminSecurityThreats -> exportSecurityThreatsCsv -> Blob download

import type { SuperadminSecurityFailedLogin } from '@/app/frontend_superadmin/superadmin_security/security_threats/types/SuperadminSecurityThreatsOperationsPanelsComponentTypes';

function sanitizeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildSecurityThreatsCsv(rows: readonly SuperadminSecurityFailedLogin[]): string {
  const headers = ['ID', 'Severity', 'Status', 'Source IP', 'Target', 'Summary', 'Detected At'];
  const csvRows = rows.map((row) =>
    [row.id, row.severity, row.status, row.ip, row.user, row.reason, row.time]
      .map(sanitizeCsvCell)
      .join(','),
  );
  return [headers.map(sanitizeCsvCell).join(','), ...csvRows].join('\n');
}

export function downloadSecurityThreatsCsv(
  rows: readonly SuperadminSecurityFailedLogin[],
  page: number,
): void {
  if (typeof document === 'undefined' || rows.length === 0) return;
  const csvContent = buildSecurityThreatsCsv(rows);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `superadmin_security_threats_page_${page}.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
