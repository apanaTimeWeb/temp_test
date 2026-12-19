import * as urlConfig from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/config/admin_accounts_seat_gap_report.url_config';
import {
  adminAccountsSeatGapReportQueryKeys,
  buildAccountsSeatGapReportScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.query_keys';
import enMessages from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/locales/admin_accounts_seat_gap_report_en.json';
import hiMessages from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/locales/admin_accounts_seat_gap_report_hi.json';
import { escapeAdminAccountingCsvCell } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportExportUtils';
import { resolveAdminAccountsSeatGapReportErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/resolveAdminAccountsSeatGapReportErrorMessage';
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

describe('Admin Accounts Seat Gap Report Enhancements', () => {
  it('exposes only typed ROUTES and API constants in url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API',
      'ADMIN_ACCOUNTS_SEAT_GAP_REPORT_ROUTES',
    ]);
    expect(urlConfig.ADMIN_ACCOUNTS_SEAT_GAP_REPORT_ROUTES.ROOT).toBe(
      '/admin/admin_accounting/accounts_seat_gap_report',
    );
    expect(urlConfig.ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API.SEAT_GAP).toBe(
      '/api/v1/admin/accounting/reports/seat-gap',
    );
  });

  it('neutralizes CSV formula payloads while preserving finite numbers and plain signed decimals', () => {
    expect(escapeAdminAccountingCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeAdminAccountingCsvCell('+cmd|calc')).toBe('"\'+cmd|calc"');
    expect(escapeAdminAccountingCsvCell('\t=1+1')).toBe('"\'\t=1+1"');
    expect(escapeAdminAccountingCsvCell('-125.50')).toBe('"-125.50"');
    expect(escapeAdminAccountingCsvCell(-42)).toBe('"-42"');
    expect(escapeAdminAccountingCsvCell('Floor "A"')).toBe('"Floor ""A"""');
  });

  it('sanitizes unsafe internal error messages while mapping timeout and network errors', () => {
    const dict = {
      network: 'Network error localized',
      timeout: 'Timeout error localized',
      generic: 'Generic seat gap load failure',
    };
    expect(
      resolveAdminAccountsSeatGapReportErrorMessage(
        new ApiResponseError('Postgres relation seats_gap missing', { statusCode: 500 }),
        dict,
      ),
    ).toBe(dict.generic);
    expect(
      resolveAdminAccountsSeatGapReportErrorMessage(
        new ApiResponseError('Request aborted', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe(dict.timeout);
    expect(
      resolveAdminAccountsSeatGapReportErrorMessage(
        new ApiResponseError('Connection reset', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe(dict.network);
    expect(
      resolveAdminAccountsSeatGapReportErrorMessage(
        new ApiResponseError('Selected date range is invalid.', { statusCode: 400 }),
        dict,
      ),
    ).toBe('Selected date range is invalid.');
    expect(resolveAdminAccountsSeatGapReportErrorMessage(new Error('Failed to fetch'), dict)).toBe(
      dict.network,
    );
  });

  it('isolates query keys and scope keys across role, library, branch, and user', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'admin', libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1' };
    const scopeC = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };

    expect(buildAccountsSeatGapReportScopeKey(scopeA)).not.toBe(
      buildAccountsSeatGapReportScopeKey(scopeB),
    );
    expect(buildAccountsSeatGapReportScopeKey(scopeA)).not.toBe(
      buildAccountsSeatGapReportScopeKey(scopeC),
    );
    expect(
      adminAccountsSeatGapReportQueryKeys.list(scopeA, { shift: 'Morning' }),
    ).not.toEqual(
      adminAccountsSeatGapReportQueryKeys.list(scopeB, { shift: 'Morning' }),
    );
    expect(
      adminAccountsSeatGapReportQueryKeys.list(scopeA, {
        shift: 'Morning',
        status: 'vacant',
      }),
    ).not.toEqual(
      adminAccountsSeatGapReportQueryKeys.list(scopeA, {
        shift: 'Night',
        status: 'maintenance',
      }),
    );
  });

  it('keeps EN and HI submodule locale keys in exact parity', () => {
    const enFlat = flatten(enMessages.ADMIN_ACCOUNTING as Record<string, unknown>);
    const hiFlat = flatten(hiMessages.ADMIN_ACCOUNTING as Record<string, unknown>);
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(hiFlat).sort());
    expect(enFlat['SEAT_GAP.ERROR_NETWORK']).toBeTruthy();
    expect(enFlat['SEAT_GAP.ERROR_TIMEOUT']).toBeTruthy();
    expect(hiFlat['SEAT_GAP.ERROR_NETWORK']).toBeTruthy();
    expect(hiFlat['SEAT_GAP.ERROR_TIMEOUT']).toBeTruthy();
  });
});
