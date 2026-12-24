// utils/SuperadminAnalyticsBillingReportsFormatters.ts
// Formatters and export tools for Superadmin Billing Reports (Rule 80 Minor Unit compliance)

import type { BillingReportTableRecord, BillingReportsOverviewData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';

const CURRENCY_SUBUNIT_MAP: Readonly<Record<string, number>> = {
  JPY: 1, KRW: 1, VND: 1, CLP: 1,
  KWD: 1000, BHD: 1000, OMR: 1000, JOD: 1000, TND: 1000, IQD: 1000, LYD: 1000,
};

const DEFAULT_EXPORT_HEADERS = [
  'Invoice No', 'Library Name', 'Branch', 'Plan', 'Billing Cycle',
  'Amount', 'Payment Status', 'Gateway/Method', 'Transaction ID', 'Invoice Date', 'Due Date',
] as const;

const getCurrencyDivisor = (currency: string): number => CURRENCY_SUBUNIT_MAP[currency.toUpperCase()] ?? 100;
const getDefaultHeaders = (currency: string): string[] =>
  DEFAULT_EXPORT_HEADERS.map((h, i) => (i === 5 ? `${h} (${currency})` : h));

export function formatBillingCurrency(amountMinor: number, currency = 'INR', locale = 'en-IN'): string {
  const safeCurrency = /^[A-Z]{3}$/i.test(currency.trim()) ? currency.trim().toUpperCase() : 'INR';
  const divisor = getCurrencyDivisor(safeCurrency);
  const decimals = divisor === 1 ? 0 : divisor === 1000 ? 3 : 2;
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: safeCurrency, minimumFractionDigits: 0, maximumFractionDigits: decimals }).format(amountMinor / divisor);
  } catch {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amountMinor / 100);
  }
}

function escapeCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function escapeExcelHtmlCell(v: unknown): string {
  const raw = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return safe.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function generateBillingReportCsv(
  records: BillingReportTableRecord[],
  currency = 'INR',
  customHeaders?: readonly string[],
): string {
  const divisor = getCurrencyDivisor(currency);
  const decimals = divisor === 1 ? 0 : divisor === 1000 ? 3 : 2;
  const headers = customHeaders ?? getDefaultHeaders(currency);
  const rows = records.map((r) => [
    r.invoiceNumber, r.libraryName, r.branchName, r.planName, r.billingCycle,
    (r.amountMinor / divisor).toFixed(decimals), r.paymentStatus, r.paymentMethod, r.transactionId, r.invoiceDate, r.dueDate,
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

export function exportBillingRecordsAsCsv(
  records: BillingReportTableRecord[],
  filename = 'billing_report.csv',
  currency = 'INR',
  customHeaders?: readonly string[],
): void {
  triggerBrowserDownload(generateBillingReportCsv(records, currency, customHeaders), filename, 'text/csv;charset=utf-8;');
}

function resolveThemeCssColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return /^[a-zA-Z0-9#(),.\s%-]+$/.test(val) && val.length > 0 ? val : fallback;
}

export function exportBillingRecordsAsExcel(
  records: BillingReportTableRecord[],
  filename = 'billing_report.xls',
  currency = 'INR',
  locale = 'en-IN',
  customHeaders?: readonly string[],
): void {
  const headers = customHeaders ?? getDefaultHeaders(currency);
  const rows = records.map((r) => [
    r.invoiceNumber, r.libraryName, r.branchName, r.planName, r.billingCycle,
    formatBillingCurrency(r.amountMinor, currency, locale), r.paymentStatus, r.paymentMethod, r.transactionId, r.invoiceDate, r.dueDate,
  ]);
  const headerBg = resolveThemeCssColor('--color-primary-hover', 'rgb(49, 46, 129)');
  const headerText = resolveThemeCssColor('--color-on-primary', 'white');
  const borderCol = resolveThemeCssColor('--color-border', 'rgb(203, 213, 225)');
  const zebraBg = resolveThemeCssColor('--color-card', 'rgb(248, 250, 252)');
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/><style>table{border-collapse:collapse;width:100%;font-family:sans-serif;font-size:12px;}th{background-color:${headerBg};color:${headerText};font-weight:bold;padding:8px;border:1px solid ${borderCol};text-align:left;}td{padding:6px;border:1px solid ${borderCol};}tr:nth-child(even){background-color:${zebraBg};}</style></head><body><table><thead><tr>${headers.map((h) => `<th scope="col">${escapeExcelHtmlCell(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeExcelHtmlCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
  triggerBrowserDownload(html, filename, 'application/vnd.ms-excel;charset=utf-8;');
}

export function downloadBillingReportJson(data: BillingReportsOverviewData, filename = 'billing_summary.json'): void {
  triggerBrowserDownload(JSON.stringify(data, null, 2), filename, 'application/json;charset=utf-8;');
}
