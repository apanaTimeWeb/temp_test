import {
  ADMIN_LOCKERS_MATRIX_API,
  ADMIN_LOCKERS_MATRIX_ROUTES,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import * as UrlConfig from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import {
  ADMIN_LOCKERS_MATRIX_QUERY_KEYS,
  buildLockersMatrixScopeKey,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import enMessages from '@/app/frontend_admin/admin_lockers/lockers_matrix/locales/admin_lockers_matrix_en.json';
import hiMessages from '@/app/frontend_admin/admin_lockers/lockers_matrix/locales/admin_lockers_matrix_hi.json';
import { escapeLockerExcelCell } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/adminLockersMatrixSpreadsheet';
import { resolveAdminLockersMatrixErrorMessage } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/resolveAdminLockersMatrixErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_lockers_matrix audit enhancements', () => {
  it('enforces strict Rule 11 url_config exports (only _ROUTES and _API)', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'ADMIN_LOCKERS_MATRIX_API',
      'ADMIN_LOCKERS_MATRIX_ROUTES',
    ]);
    expect(ADMIN_LOCKERS_MATRIX_ROUTES.ROOT).toBe('/admin/admin_lockers/lockers_matrix');
    expect(ADMIN_LOCKERS_MATRIX_API.LIST).toBe('/api/v1/admin/seats_shifts_lockers/lockers');
    expect(ADMIN_LOCKERS_MATRIX_API.BULK).toBe('/api/v1/admin/seats_shifts_lockers/lockers/bulk');
    expect(ADMIN_LOCKERS_MATRIX_API.POLICY).toBe('/api/v1/admin/seats_shifts_lockers/lockers/policy');
    expect(ADMIN_LOCKERS_MATRIX_API.BY_ID('l/1')).toBe('/api/v1/admin/seats_shifts_lockers/lockers/l%2F1');
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection', () => {
    expect(escapeLockerExcelCell('<script>"x" & \'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;',
    );
    expect(escapeLockerExcelCell('=CMD|calc')).toBe('&#39;=CMD|calc');
    expect(escapeLockerExcelCell('+1+1')).toBe('&#39;+1+1');
    expect(escapeLockerExcelCell('-2')).toBe('&#39;-2');
    expect(escapeLockerExcelCell('@SUM(A1)')).toBe('&#39;@SUM(A1)');
  });

  it('masks raw internal error details and maps network/timeout safely', () => {
    const dict = { network: 'Network down', timeout: 'Timed out', generic: 'Safe fallback' };
    expect(
      resolveAdminLockersMatrixErrorMessage(new ApiResponseError('PrismaClientKnownRequestError: SQL error'), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminLockersMatrixErrorMessage(new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }), dict),
    ).toBe('Timed out');
    expect(
      resolveAdminLockersMatrixErrorMessage(new ApiResponseError('failed', { errorCode: 'NETWORK_ERROR' }), dict),
    ).toBe('Network down');
    expect(resolveAdminLockersMatrixErrorMessage(new ApiResponseError('Locker code already exists.'), dict)).toBe(
      'Locker code already exists.',
    );
    expect(
      resolveAdminLockersMatrixErrorMessage(new ApiResponseError('Upstream timeout', { statusCode: 504 }), dict),
    ).toBe('Timed out');
    expect(
      resolveAdminLockersMatrixErrorMessage(new ApiResponseError('ADMIN.LOCKERS_MATRIX.CONFLICT', { statusCode: 409 }), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminLockersMatrixErrorMessage(new ApiResponseError('violates foreign key constraint', { statusCode: 400 }), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminLockersMatrixErrorMessage(new ApiResponseError('Any friendly 500 text', { statusCode: 500 }), dict),
    ).toBe('Safe fallback');
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const keyA = ADMIN_LOCKERS_MATRIX_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' },
      { resource: 'locker-matrix' },
    );
    const keyB = ADMIN_LOCKERS_MATRIX_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2', role: 'admin' },
      { resource: 'locker-matrix' },
    );
    expect(keyA).not.toEqual(keyB);
    expect(buildLockersMatrixScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' })).not.toBe(
      buildLockersMatrixScopeKey({ libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1', role: 'admin' }),
    );
  });

  it('maintains EN/HI locale parity including new lockerNotFound/lockerError keys', () => {
    const enKeys = Object.keys(enMessages.ADMIN_LOCKERS).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_LOCKERS).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const required of [
      'lockerNotFoundTitle',
      'lockerNotFoundDescription',
      'lockerNotFoundBackToMatrix',
      'lockerErrorNetwork',
      'lockerErrorTimeout',
      'lockerErrorGeneric',
    ]) {
      expect(enKeys).toContain(required);
    }
  });
});
