import {
  ADMIN_SHIFTS_GAP_API,
  ADMIN_SHIFTS_GAP_ROUTES,
} from '@/app/frontend_admin/admin_shifts/shifts_gap/config/admin_shifts_gap.url_config';
import * as UrlConfig from '@/app/frontend_admin/admin_shifts/shifts_gap/config/admin_shifts_gap.url_config';
import {
  ADMIN_SHIFTS_GAP_QUERY_KEYS,
  buildShiftsGapScopeKey,
} from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.query_keys';
import enMessages from '@/app/frontend_admin/admin_shifts/shifts_gap/locales/admin_shifts_gap_en.json';
import hiMessages from '@/app/frontend_admin/admin_shifts/shifts_gap/locales/admin_shifts_gap_hi.json';
import { escapeShiftGapCsvCell } from '@/app/frontend_admin/admin_shifts/shifts_gap/utils/exportAdminShiftsGapCsv';
import {
  resolveAdminShiftsGapErrorMessage,
  toShiftsGapApiError,
} from '@/app/frontend_admin/admin_shifts/shifts_gap/utils/resolveAdminShiftsGapErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_shifts_gap audit enhancements', () => {
  it('enforces strict Rule 11 url_config exports (only _ROUTES and _API)', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'ADMIN_SHIFTS_GAP_API',
      'ADMIN_SHIFTS_GAP_ROUTES',
    ]);
    expect(ADMIN_SHIFTS_GAP_ROUTES.ROOT).toBe('/admin/admin_shifts/shifts_gap');
    expect(ADMIN_SHIFTS_GAP_API.LIST).toBe('/api/v1/admin/shifts/gap');
  });

  it('preserves API error metadata in toShiftsGapApiError', () => {
    const err = toShiftsGapApiError(
      { message: 'Branch not found', errorCode: 'NOT_FOUND', statusCode: 404, requestId: 'req-gap-99' },
      'Fallback',
    );
    expect(err).toBeInstanceOf(ApiResponseError);
    expect(err.errorCode).toBe('NOT_FOUND');
    expect(err.statusCode).toBe(404);
    expect(err.requestId).toBe('req-gap-99');
  });

  it('masks raw internal error details and maps network/timeout safely', () => {
    const dict = { network: 'Network down', timeout: 'Timed out', generic: 'Safe fallback' };
    expect(
      resolveAdminShiftsGapErrorMessage(new ApiResponseError('PrismaClientKnownRequestError: SQL error'), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsGapErrorMessage(new ApiResponseError('SHIFTS_GAP_DB_ERROR'), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsGapErrorMessage(new ApiResponseError('relation "admin_shifts" does not exist'), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsGapErrorMessage(new ApiResponseError('Server exploded', { statusCode: 500 }), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsGapErrorMessage(new ApiResponseError('Gateway timeout', { statusCode: 504 }), dict),
    ).toBe('Timed out');
    expect(
      resolveAdminShiftsGapErrorMessage(new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }), dict),
    ).toBe('Timed out');
    expect(
      resolveAdminShiftsGapErrorMessage(new ApiResponseError('failed', { errorCode: 'NETWORK_ERROR' }), dict),
    ).toBe('Network down');
    expect(resolveAdminShiftsGapErrorMessage(new ApiResponseError('Shift gap data unavailable.'), dict)).toBe(
      'Shift gap data unavailable.',
    );
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const keyA = ADMIN_SHIFTS_GAP_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' });
    const keyB = ADMIN_SHIFTS_GAP_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2', role: 'admin' });
    expect(keyA).not.toEqual(keyB);
    expect(buildShiftsGapScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' })).not.toBe(
      buildShiftsGapScopeKey({ libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1', role: 'admin' }),
    );
  });

  it('neutralizes CSV formula injection while preserving finite numbers', () => {
    expect(escapeShiftGapCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeShiftGapCsvCell('+cmd|"/C calc"')).toBe('"\'+cmd|""/C calc"""');
    expect(escapeShiftGapCsvCell(42)).toBe('"42"');
  });

  it('maintains EN/HI locale parity including new gapNotFound/gapError keys', () => {
    const enKeys = Object.keys(enMessages.ADMIN_SHIFTS_GAP).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_SHIFTS_GAP).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const required of [
      'gapNotFoundTitle',
      'gapNotFoundDescription',
      'gapNotFoundBackToShiftGap',
      'gapErrorNetwork',
      'gapErrorTimeout',
      'gapErrorGeneric',
    ]) {
      expect(enKeys).toContain(required);
    }
  });
});
