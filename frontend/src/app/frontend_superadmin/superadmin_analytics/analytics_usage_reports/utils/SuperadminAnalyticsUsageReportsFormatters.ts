// utils/SuperadminAnalyticsUsageReportsFormatters.ts
// Formatters and client-side export utilities for Usage Reports

import type { UsageReportTableRecord, UsageReportsOverviewData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';

export function formatUsageNumber(val: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale).format(val);
}

export function formatStorageSize(megabytes: number): string {
  const safeMb = Number.isFinite(megabytes) ? Math.max(0, megabytes) : 0;
  if (safeMb < 1024) {
    return `${safeMb} MB`;
  }
  const gigabytes = safeMb / 1024;
  if (gigabytes < 1024) {
    return `${gigabytes.toFixed(1)} GB`;
  }
  return `${(gigabytes / 1024).toFixed(2)} TB`;
}

function escapeCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function generateUsageReportCsv(records: UsageReportTableRecord[]): string {
  const headers = ['Library Code', 'Library Name', 'Plan', 'Branch', 'Active Members', 'Storage Used (MB)', 'Storage Formatted', 'API Calls'];
  const rows = records.map((r) => [
    r.libraryCode, r.libraryName, r.plan, r.branchName || 'HQ', r.membersCount,
    r.storageMb, formatStorageSize(r.storageMb), r.apiCalls,
  ].map(escapeCsvCell));
  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export function triggerBrowserDownload(content: string, filename: string, mimeType: string): void {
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

export function exportUsageRecordsAsCsv(records: UsageReportTableRecord[], filename = 'usage_report.csv'): void {
  const csv = generateUsageReportCsv(records);
  triggerBrowserDownload(csv, filename, 'text/csv;charset=utf-8;');
}

function resolveThemeCssColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return val || fallback;
}

function escapeExcelCell(v: unknown): string {
  const s = String(v ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return formulaSafe
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function exportUsageRecordsAsExcel(records: UsageReportTableRecord[], filename = 'usage_report.xls'): void {
  const headers = ['Library Code', 'Library Name', 'Plan', 'Branch', 'Active Members', 'Storage Used (MB)', 'Storage Formatted', 'API Calls'];
  const rows = records.map((r) => [
    r.libraryCode, r.libraryName, r.plan, r.branchName || 'HQ', r.membersCount, r.storageMb, formatStorageSize(r.storageMb), r.apiCalls,
  ]);

  const headerBg = resolveThemeCssColor('--color-success', 'rgb(5, 150, 105)');
  const headerText = resolveThemeCssColor('--color-on-primary', 'white');
  const borderCol = resolveThemeCssColor('--color-border', 'rgb(203, 213, 225)');
  const zebraBg = resolveThemeCssColor('--color-card', 'rgb(240, 253, 244)');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Usage</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; } th { background-color: ${headerBg}; color: ${headerText}; font-weight: bold; padding: 8px; border: 1px solid ${borderCol}; text-align: left; } td { padding: 6px; border: 1px solid ${borderCol}; } tr:nth-child(even) { background-color: ${zebraBg}; }</style>
    </head>
    <body>
      <table><thead><tr>${headers.map((h) => `<th scope="col">${escapeExcelCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </body>
    </html>
  `.trim();

  triggerBrowserDownload(html, filename, 'application/vnd.ms-excel;charset=utf-8;');
}

export function downloadUsageReportJson(data: UsageReportsOverviewData, filename = 'usage_summary.json'): void {
  const json = JSON.stringify(data, null, 2);
  triggerBrowserDownload(json, filename, 'application/json;charset=utf-8;');
}
