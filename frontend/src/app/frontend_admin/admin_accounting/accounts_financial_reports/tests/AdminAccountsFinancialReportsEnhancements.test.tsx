import * as urlConfig from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/config/admin_accounts_financial_reports.url_config';
import {
  adminAccountsFinancialReportsQueryKeys,
  buildAccountsFinancialReportsScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.query_keys';
import enMessages from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/locales/admin_accounts_financial_reports_en.json';
import hiMessages from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/locales/admin_accounts_financial_reports_hi.json';
import {
  escapeFinancialCsvCell,
  escapeFinancialExcelCell,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsSpreadsheet';
import { resolveAdminAccountsFinancialReportsErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/resolveAdminAccountsFinancialReportsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

function flatten(obj: Record<string, unknown>, prefix = '', out: Record<string, unknown> = {}) {
  for (const [key, val] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      flatten(val as Record<string, unknown>, full, out);
    } else {
      out[full] = val;
    }
  }
  return out;
}

describe('Admin Accounts Financial Reports Enhancements', () => {
  it('exposes only typed ROUTES and API constants in url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API',
      'ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES',
    ]);
    expect(urlConfig.ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES.ROOT).toBe(
      '/admin/admin_accounting/accounts_financial_reports',
    );
    expect(urlConfig.ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API.FINANCIAL).toBe(
      '/api/v1/admin/accounting/reports/financial',
    );
  });

  it('escapes HTML entities and neutralizes formula payloads while preserving plain signed decimals', () => {
    expect(escapeFinancialExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeFinancialExcelCell('<script>"x"&\'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;',
    );
    expect(escapeFinancialExcelCell('-1250.50')).toBe('-1250.50');
    expect(escapeFinancialExcelCell(-42)).toBe('-42');
    expect(escapeFinancialCsvCell('+cmd|calc')).toBe('"\'+cmd|calc"');
    expect(escapeFinancialCsvCell('-125.00')).toBe('"-125.00"');
    expect(escapeFinancialCsvCell('Rent "Main"')).toBe('"Rent ""Main"""');
  });

  it('sanitizes unsafe internal error messages while mapping timeout and network errors', () => {
    const dict = {
      network: 'Network error localized',
      timeout: 'Timeout error localized',
      generic: 'Generic load failure',
    };
    expect(
      resolveAdminAccountsFinancialReportsErrorMessage(
        new ApiResponseError('Prisma syntax error at SELECT * FROM ledger', { statusCode: 500 }),
        dict,
      ),
    ).toBe(dict.generic);
    expect(
      resolveAdminAccountsFinancialReportsErrorMessage(
        new ApiResponseError('Request aborted', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe(dict.timeout);
    expect(
      resolveAdminAccountsFinancialReportsErrorMessage(
        new ApiResponseError('Connection reset', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe(dict.network);
    expect(
      resolveAdminAccountsFinancialReportsErrorMessage(
        new ApiResponseError('Custom report range exceeds 24 months.', { statusCode: 400 }),
        dict,
      ),
    ).toBe('Custom report range exceeds 24 months.');
    expect(resolveAdminAccountsFinancialReportsErrorMessage(new Error('Failed to fetch'), dict)).toBe(
      dict.network,
    );
  });

  it('isolates query keys and scope keys across role, library, branch, and user', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'admin', libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1' };
    const scopeC = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };

    expect(buildAccountsFinancialReportsScopeKey(scopeA)).not.toBe(
      buildAccountsFinancialReportsScopeKey(scopeB),
    );
    expect(buildAccountsFinancialReportsScopeKey(scopeA)).not.toBe(
      buildAccountsFinancialReportsScopeKey(scopeC),
    );
    expect(
      adminAccountsFinancialReportsQueryKeys.report(scopeA, { period: 'monthly' }),
    ).not.toEqual(
      adminAccountsFinancialReportsQueryKeys.report(scopeB, { period: 'monthly' }),
    );
    expect(
      adminAccountsFinancialReportsQueryKeys.report(scopeA, {
        period: 'custom',
        startDate: '2026-01-01',
        endDate: '2026-01-31',
      }),
    ).not.toEqual(
      adminAccountsFinancialReportsQueryKeys.report(scopeA, {
        period: 'custom',
        startDate: '2026-02-01',
        endDate: '2026-02-28',
      }),
    );
  });

  it('keeps EN and HI submodule locale keys in exact parity', () => {
    const enFlat = flatten(enMessages.ADMIN_ACCOUNTING as Record<string, unknown>);
    const hiFlat = flatten(hiMessages.ADMIN_ACCOUNTING as Record<string, unknown>);
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(hiFlat).sort());
    expect(enFlat['FINANCIAL_REPORTS.ERROR_NETWORK']).toBeTruthy();
    expect(enFlat['FINANCIAL_REPORTS.ERROR_TIMEOUT']).toBeTruthy();
    expect(hiFlat['FINANCIAL_REPORTS.ERROR_NETWORK']).toBeTruthy();
    expect(hiFlat['FINANCIAL_REPORTS.ERROR_TIMEOUT']).toBeTruthy();
    expect(enFlat['FINANCIAL_REPORTS.SERIES_REFUNDS']).toBeTruthy();
    expect(hiFlat['FINANCIAL_REPORTS.SERIES_REFUNDS']).toBeTruthy();
  });

  it('uses http-status-codes StatusCodes constants instead of raw HTTP numbers', async () => {
    const { ADMIN_ACCOUNTS_FINANCIAL_REPORTS_HTTP_STATUS } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_financial_reports/constants/admin_accounts_financial_reports.constants'
    );
    const { StatusCodes } = await import('http-status-codes');
    expect(ADMIN_ACCOUNTS_FINANCIAL_REPORTS_HTTP_STATUS.OK).toBe(StatusCodes.OK);
    expect(ADMIN_ACCOUNTS_FINANCIAL_REPORTS_HTTP_STATUS.REQUEST_TIMEOUT).toBe(StatusCodes.REQUEST_TIMEOUT);
    expect(ADMIN_ACCOUNTS_FINANCIAL_REPORTS_HTTP_STATUS.INTERNAL_SERVER_ERROR).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
  });
});
