import {
  ADMIN_SHIFTS_MANAGEMENT_API,
  ADMIN_SHIFTS_MANAGEMENT_ROUTES,
} from '@/app/frontend_admin/admin_shifts/shifts_management/config/admin_shifts_management.url_config';
import * as UrlConfig from '@/app/frontend_admin/admin_shifts/shifts_management/config/admin_shifts_management.url_config';
import {
  ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS,
  buildShiftsManagementScopeKey,
} from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.query_keys';
import enMessages from '@/app/frontend_admin/admin_shifts/shifts_management/locales/admin_shifts_management_en.json';
import hiMessages from '@/app/frontend_admin/admin_shifts/shifts_management/locales/admin_shifts_management_hi.json';
import {
  resolveAdminShiftsManagementErrorMessage,
  toShiftsApiError,
} from '@/app/frontend_admin/admin_shifts/shifts_management/utils/resolveAdminShiftsManagementErrorMessage';
import {
  buildShiftCreatePayload,
  resolveShiftBranchId,
} from '@/app/frontend_admin/admin_shifts/shifts_management/utils/adminShiftsManagementMapper';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_shifts_management audit enhancements', () => {
  it('enforces strict Rule 11 url_config exports (only _ROUTES and _API)', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'ADMIN_SHIFTS_MANAGEMENT_API',
      'ADMIN_SHIFTS_MANAGEMENT_ROUTES',
    ]);
    expect(ADMIN_SHIFTS_MANAGEMENT_ROUTES.ROOT).toBe('/admin/admin_shifts/shifts_management');
    expect(ADMIN_SHIFTS_MANAGEMENT_API.LIST).toBe('/api/v1/admin/shifts');
    expect(ADMIN_SHIFTS_MANAGEMENT_API.BY_ID('sh/1')).toBe('/api/v1/admin/shifts/sh%2F1');
  });

  it('preserves API error metadata in toShiftsApiError', () => {
    const err = toShiftsApiError(
      { message: 'Shift overlaps existing slot.', errorCode: 'SHIFT_OVERLAP', statusCode: 409, requestId: 'req-42' },
      'Fallback',
    );
    expect(err).toBeInstanceOf(ApiResponseError);
    expect(err.errorCode).toBe('SHIFT_OVERLAP');
    expect(err.statusCode).toBe(409);
    expect(err.requestId).toBe('req-42');
  });

  it('masks raw internal error details and maps network/timeout safely', () => {
    const dict = {
      network: 'Network down',
      timeout: 'Timed out',
      generic: 'Safe fallback',
    };
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SQL syntax error'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('SHIFTS_MANAGEMENT_DB_ERROR'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('relation "admin_shifts" does not exist'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('Database exploded', { statusCode: 500 }),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('Gateway timeout', { statusCode: 504 }),
        dict,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('failed', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe('Network down');
    expect(
      resolveAdminShiftsManagementErrorMessage(
        new ApiResponseError('Shift overlaps existing slot.'),
        dict,
      ),
    ).toBe('Shift overlaps existing slot.');
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const keyA = ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({
      libraryId: 'lib-1',
      branchId: 'br-1',
      userId: 'u-1',
      role: 'admin',
    });
    const keyB = ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({
      libraryId: 'lib-1',
      branchId: 'br-1',
      userId: 'u-2',
      role: 'admin',
    });
    expect(keyA).not.toEqual(keyB);
    expect(buildShiftsManagementScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' })).not.toBe(
      buildShiftsManagementScopeKey({ libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1', role: 'admin' }),
    );
  });

  it('maintains EN/HI locale parity including new route/error keys', () => {
    const enKeys = Object.keys(enMessages.ADMIN_SHIFTS).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_SHIFTS).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const required of [
      'notFoundTitle',
      'notFoundDescription',
      'notFoundBackToShifts',
      'errorNetwork',
      'errorTimeout',
      'errorGeneric',
    ]) {
      expect(enKeys).toContain(required);
    }
  });

  it('validates full RFC 4122 UUIDs and normalizes ALL/all branch scopes consistently', () => {
    const validUuid = '22222222-2222-4222-8222-222222222222';
    const baseShift = {
      id: 's1',
      name: 'Morning',
      startTime: '06:00',
      endTime: '12:00',
      capacity: 20,
      occupancy: 0,
      active: true,
      branchName: 'Main',
      monthlyPrice: 500,
    };
    expect(buildShiftCreatePayload(baseShift, validUuid).branchId).toBe(validUuid);
    expect(buildShiftCreatePayload(baseShift, '22222222-2222-').branchId).toBeUndefined();
    expect(buildShiftCreatePayload(baseShift, '22222222-2222-9222-8222-222222222222').branchId).toBeUndefined();
    expect(resolveShiftBranchId('ALL', validUuid)).toBe(validUuid);
    expect(resolveShiftBranchId(' all ', validUuid)).toBe(validUuid);
    expect(resolveShiftBranchId('All', validUuid)).toBe(validUuid);
    expect(
      ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'ALL' }),
    ).toEqual(
      ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'all' }),
    );
    expect(
      ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: undefined }),
    ).toEqual(
      ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: ' ALL ' }),
    );
  });
});
