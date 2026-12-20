import * as urlConfig from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/config/admin_accounts_seat_gap_report.url_config';
import {
  adminAccountsSeatGapReportQueryKeys,
  buildAccountsSeatGapReportScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.query_keys';
import enMessages from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/locales/admin_accounts_seat_gap_report_en.json';
import hiMessages from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/locales/admin_accounts_seat_gap_report_hi.json';
import { ADMIN_ACCOUNTS_SEAT_GAP_REPORT_HTTP_STATUS } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/constants/admin_accounts_seat_gap_report.constants';
import {
  buildAdminAccountsSeatGapReportCsv,
  escapeAdminAccountingCsvCell,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportExportUtils';
import { matchesSeatGapShiftFilter } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';
import { resolveAdminAccountsSeatGapReportErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/resolveAdminAccountsSeatGapReportErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { StatusCodes } from 'http-status-codes';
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
    expect(enFlat['SEAT_GAP.TWENTY_FOUR_HOUR']).toBeTruthy();
    expect(enFlat['SEAT_GAP.UNASSIGNED']).toBeTruthy();
    expect(hiFlat['SEAT_GAP.TWENTY_FOUR_HOUR']).toBeTruthy();
    expect(hiFlat['SEAT_GAP.UNASSIGNED']).toBeTruthy();
  });

  it('uses StatusCodes, mirrors backend shift prefix filter, and propagates ISO currency in CSV', () => {
    expect(ADMIN_ACCOUNTS_SEAT_GAP_REPORT_HTTP_STATUS.OK).toBe(StatusCodes.OK);
    expect(ADMIN_ACCOUNTS_SEAT_GAP_REPORT_HTTP_STATUS.REQUEST_TIMEOUT).toBe(StatusCodes.REQUEST_TIMEOUT);
    expect(matchesSeatGapShiftFilter('Morning Shift', 'Morning')).toBe(true);
    expect(matchesSeatGapShiftFilter('Morning', 'Morning')).toBe(true);
    expect(matchesSeatGapShiftFilter('Evening Shift', 'Morning')).toBe(false);
    expect(matchesSeatGapShiftFilter('Unassigned', 'Morning')).toBe(false);
    const csv = buildAdminAccountsSeatGapReportCsv(
      [{ seatId: 's1', seatNo: 'A1', shift: 'Unassigned', floor: 'F1', lastOccupied: '2026-12-01', gapDays: 3, revenueLoss: 5000, currency: 'USD', status: 'vacant' }],
      { locale: 'en-US', currency: 'USD' },
    );
    expect(csv).toContain('Revenue Loss (USD)');
    expect(csv).toContain('$50.00');
  });
});
