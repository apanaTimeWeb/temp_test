'use client';

import type { FinancialReportExportSpec } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsExportTypes';
import { adminAccountingMinorToMajor, resolveCurrencyFractionDigits, resolveSafeCurrency } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsFormatCurrency';

const localIsoDate = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const resolveLocale = (loc?: string) => (loc === 'hi' ? 'hi-IN' : loc === 'en' ? 'en-IN' : (loc || 'en-IN'));

function triggerSpreadsheetDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.hidden = true;
  document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const FORMULA_PREFIX = /^[\u0000-\u0020]*[=+\-@\t\r]/;
const PLAIN_SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;

function neutralizeFormula(value: unknown): string {
  const text = String(value ?? '');
  if (typeof value === 'number' && Number.isFinite(value)) return text;
  return PLAIN_SIGNED_NUMBER.test(text.trim()) || !FORMULA_PREFIX.test(text) ? text : `'${text}`;
}

export function escapeFinancialHtml(value: unknown): string {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
export const escapeFinancialExcelCell = (value: unknown): string => escapeFinancialHtml(neutralizeFormula(value));
export const escapeFinancialCsvCell = (value: unknown): string => `"${neutralizeFormula(value).replaceAll('"', '""')}"`;

export function exportFinancialReportCsv(spec: FinancialReportExportSpec): void {
  const currency = resolveSafeCurrency(spec.currency);
  const locale = resolveLocale(spec.locale);
  const digits = resolveCurrencyFractionDigits(currency, locale);
  const csvAmt = (minor: number) => adminAccountingMinorToMajor(minor, currency, locale).toFixed(digits);
  const pnlHeaders = ['Period / Month', `Total Revenue (${currency})`, `Operational Expenses (${currency})`, `Net Profit (${currency})`, 'Profit Margin (%)'];
  const pnlRows = spec.rows.map((r) => {
    const profit = r.incomeMinor - r.expenseMinor - (r.refundMinor ?? 0);
    const margin = r.incomeMinor > 0 ? ((profit / r.incomeMinor) * 100).toFixed(1) : '0.0';
    return [r.month, csvAmt(r.incomeMinor), csvAmt(r.expenseMinor), csvAmt(profit), `${margin}%`].map(escapeFinancialCsvCell);
  });
  const categoryHeaders = ['Expense Category', `Disbursed Amount (${currency})`, 'Portfolio Share (%)'];
  const categoryRows = spec.categories.map((c) => [c.category, csvAmt(c.amountMinor), `${c.pct}%`].map(escapeFinancialCsvCell));
  const totalRefundsMinor = spec.totalRefundsMinor ?? 0;
  const totalProfitMinor = spec.totalIncomeMinor - spec.totalExpenseMinor - totalRefundsMinor;
  const totalMargin = spec.totalIncomeMinor > 0 ? ((totalProfitMinor / spec.totalIncomeMinor) * 100).toFixed(1) : '0.0';
  const refundRow = totalRefundsMinor > 0 ? ['FEE REFUNDS', csvAmt(0), csvAmt(totalRefundsMinor), csvAmt(-totalRefundsMinor), '—'].map(escapeFinancialCsvCell).join(',') : '';
  const totalRow = ['TOTAL', csvAmt(spec.totalIncomeMinor), csvAmt(spec.totalExpenseMinor + totalRefundsMinor), csvAmt(totalProfitMinor), `${totalMargin}%`].map(escapeFinancialCsvCell).join(',');

  const csv = [
    'SMART LIBRARY FINANCIAL STATEMENT & PROFIT AND LOSS AUDIT REPORT',
    `Reporting Period,${escapeFinancialCsvCell(spec.period)}`,
    spec.customStartDate && spec.customEndDate ? `Custom Date Range,${escapeFinancialCsvCell(`${spec.customStartDate} to ${spec.customEndDate}`)}` : '',
    `Generated Date,${escapeFinancialCsvCell(localIsoDate())}`,
    '',
    'SECTION 1: REVENUE AND EXPENSE SUMMARY',
    pnlHeaders.map(escapeFinancialCsvCell).join(','),
    ...pnlRows.map((r) => r.join(',')),
    refundRow,
    totalRow,
    '',
    'SECTION 2: OPERATIONAL EXPENSE CATEGORY BREAKDOWN',
    categoryHeaders.map(escapeFinancialCsvCell).join(','),
    ...categoryRows.map((r) => r.join(',')),
  ].filter(Boolean).join('\n');

  triggerSpreadsheetDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `admin-financial-pnl-report-${spec.period}-${localIsoDate()}.csv`);
}

export function exportFinancialReportExcel(spec: FinancialReportExportSpec): void {
  const currency = resolveSafeCurrency(spec.currency);
  const locale = resolveLocale(spec.locale);
  const digits = resolveCurrencyFractionDigits(currency, locale);
  const amt = (minor: number) => adminAccountingMinorToMajor(minor, currency, locale).toFixed(digits);
  const totalRefundsMinor = spec.totalRefundsMinor ?? 0;
  const totalProfitMinor = spec.totalIncomeMinor - spec.totalExpenseMinor - totalRefundsMinor;
  const totalMargin = spec.totalIncomeMinor > 0 ? ((totalProfitMinor / spec.totalIncomeMinor) * 100).toFixed(1) : '0.0';
  const pnlHeaders = ['Period / Month', `Total Revenue (${currency})`, `Operating Expenses (${currency})`, `Net Profit (${currency})`, 'Profit Margin (%)'];
  const catHeaders = ['Expense Category', `Disbursed Amount (${currency})`, 'Portfolio Share (%)'];

  const lines = [
    escapeFinancialCsvCell('SMART LIBRARY SYSTEM - FINANCIAL STATEMENT & P&L REPORT'),
    [escapeFinancialCsvCell('Period'), escapeFinancialCsvCell(spec.period.toUpperCase()), spec.customStartDate ? escapeFinancialCsvCell(`${spec.customStartDate} to ${spec.customEndDate ?? ''}`) : '', escapeFinancialCsvCell('Generated'), escapeFinancialCsvCell(new Date().toLocaleString(locale))].filter(Boolean).join(','),
    '',
    escapeFinancialCsvCell('1. Revenue & Operating Performance Statement'),
    pnlHeaders.map(escapeFinancialCsvCell).join(','),
    ...spec.rows.map((r) => {
      const p = r.incomeMinor - r.expenseMinor - (r.refundMinor ?? 0);
      const m = r.incomeMinor > 0 ? ((p / r.incomeMinor) * 100).toFixed(1) : '0.0';
      return [r.month, amt(r.incomeMinor), amt(r.expenseMinor), amt(p), `${m}%`].map(escapeFinancialCsvCell).join(',');
    }),
    totalRefundsMinor > 0 ? ['Fee Refunds', amt(0), amt(totalRefundsMinor), amt(-totalRefundsMinor), '—'].map(escapeFinancialCsvCell).join(',') : '',
    ['TOTAL', amt(spec.totalIncomeMinor), amt(spec.totalExpenseMinor + totalRefundsMinor), amt(totalProfitMinor), `${totalMargin}%`].map(escapeFinancialCsvCell).join(','),
    '',
    escapeFinancialCsvCell('2. Expense Category Breakdown'),
    catHeaders.map(escapeFinancialCsvCell).join(','),
    ...spec.categories.map((c) => [c.category, amt(c.amountMinor), `${Number(c.pct)}%`].map(escapeFinancialCsvCell).join(',')),
  ].filter(Boolean);

  // Genuine UTF-8 BOM CSV avoids Excel HTML-as-.xls format/security warnings without unapproved dependencies.
  triggerSpreadsheetDownload(
    new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' }),
    `admin-financial-pnl-report-${spec.period}-${localIsoDate()}-excel.csv`,
  );
}
