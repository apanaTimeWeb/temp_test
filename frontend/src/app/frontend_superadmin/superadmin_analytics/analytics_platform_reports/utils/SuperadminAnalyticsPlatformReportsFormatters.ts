// utils/SuperadminAnalyticsPlatformReportsFormatters.ts
// Formatters and client export utilities for Platform Reports

import type {
  PlatformReportTableRecord,
  PlatformReportsOverviewData,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';

export const DEFAULT_PLATFORM_EXPORT_HEADERS = [
  'Library ID', 'Library Name', 'Branches', 'City', 'State',
  'Admin Name', 'Admin Email', 'Plan', 'Status', 'Payment Status', 'Created Date',
] as const;

const SAFE_CSS_COLOR_RE = /^(?:#[0-9a-fA-F]{3,8}|(?:rgb|hsl)a?\([\d\s.,%/+-]+\)|[a-zA-Z]{3,20})$/;

export function formatPlatformReportNumber(val: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale).format(Number.isFinite(val) ? val : 0);
}

export function formatPlatformReportPercent(val: number): string {
  const safe = Number.isFinite(val) ? val : 0;
  return `${safe >= 0 ? '+' : ''}${safe.toFixed(1)}%`;
}

function escapeCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function escapeExcelHtmlCell(v: unknown): string {
  const raw = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return safe
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toExportRows(records: PlatformReportTableRecord[]) {
  return records.map((r) => [
    r.libraryCode, r.libraryName, r.branchCount, r.city, r.state,
    r.adminName, r.adminEmail, r.plan, r.status, r.paymentStatus, r.createdDate,
  ]);
}

export function generatePlatformReportCsv(
  records: PlatformReportTableRecord[],
  headers: readonly string[] = DEFAULT_PLATFORM_EXPORT_HEADERS,
): string {
  const rows = toExportRows(records).map((row) => row.map(escapeCsvCell));
  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export function triggerBrowserFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob(['\uFEFF', content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportPlatformRecordsAsCsv(
  records: PlatformReportTableRecord[],
  filename = 'platform_report.csv',
  headers: readonly string[] = DEFAULT_PLATFORM_EXPORT_HEADERS,
): void {
  triggerBrowserFileDownload(generatePlatformReportCsv(records, headers), filename, 'text/csv;charset=utf-8;');
}

function resolveThemeCssColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return SAFE_CSS_COLOR_RE.test(val) ? val : fallback;
}

export function exportPlatformRecordsAsExcel(
  records: PlatformReportTableRecord[],
  filename = 'platform_report.xls',
  headers: readonly string[] = DEFAULT_PLATFORM_EXPORT_HEADERS,
): void {
  const rows = toExportRows(records);
  const headerBg = resolveThemeCssColor('--color-info', 'rgb(2, 132, 199)');
  const headerText = resolveThemeCssColor('--color-on-primary', 'white');
  const borderCol = resolveThemeCssColor('--color-border', 'rgb(203, 213, 225)');
  const zebraBg = resolveThemeCssColor('--color-card', 'rgb(240, 249, 255)');
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Platform</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; } th { background-color: ${headerBg}; color: ${headerText}; font-weight: bold; padding: 8px; border: 1px solid ${borderCol}; text-align: left; } td { padding: 6px; border: 1px solid ${borderCol}; } tr:nth-child(even) { background-color: ${zebraBg}; }</style>
    </head>
    <body>
      <table><thead><tr>${headers.map((h) => `<th scope="col">${escapeExcelHtmlCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeExcelHtmlCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </body>
    </html>
  `.trim();
  triggerBrowserFileDownload(html, filename, 'application/vnd.ms-excel;charset=utf-8;');
}

export function downloadPlatformReportJson(data: PlatformReportsOverviewData, filename = 'platform_summary.json'): void {
  triggerBrowserFileDownload(JSON.stringify(data, null, 2), filename, 'application/json;charset=utf-8;');
}
