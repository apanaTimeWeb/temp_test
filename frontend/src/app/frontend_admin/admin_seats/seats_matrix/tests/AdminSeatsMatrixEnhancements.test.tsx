import {
  ADMIN_SEATS_MATRIX_API,
  ADMIN_SEATS_MATRIX_ROUTES,
} from '@/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config';
import * as UrlConfig from '@/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config';
import {
  ADMIN_SEAT_MATRIX_QUERY_KEYS,
  buildSeatMatrixScopeKey,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import enMessages from '@/app/frontend_admin/admin_seats/seats_matrix/locales/admin_seats_matrix_en.json';
import hiMessages from '@/app/frontend_admin/admin_seats/seats_matrix/locales/admin_seats_matrix_hi.json';
import { escapeSeatMatrixExcelCell } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixSpreadsheet';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_seats_matrix audit enhancements', () => {
  it('enforces strict Rule 11 url_config exports (only _ROUTES and _API)', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'ADMIN_SEATS_MATRIX_API',
      'ADMIN_SEATS_MATRIX_ROUTES',
    ]);
    expect(ADMIN_SEATS_MATRIX_ROUTES.ROOT).toBe('/admin/admin_seats/seats_matrix');
    expect(Object.keys(ADMIN_SEATS_MATRIX_API).sort()).toEqual([
      'LIST',
      'OPTIONS',
      'SEATS',
      'SEAT_ALLOCATE',
      'SEAT_SHIFT',
      'SEAT_STATUS',
      'SEAT_VACATE',
    ]);
    expect(ADMIN_SEATS_MATRIX_API.SEAT_ALLOCATE('a/b')).toBe(
      '/api/v1/admin/seats_shifts_lockers/seat-matrix/a%2Fb/allocate',
    );
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection', () => {
    expect(escapeSeatMatrixExcelCell('<script>"x" & \'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;',
    );
    expect(escapeSeatMatrixExcelCell('=CMD|calc')).toBe('&#39;=CMD|calc');
    expect(escapeSeatMatrixExcelCell('+1+1')).toBe('&#39;+1+1');
    expect(escapeSeatMatrixExcelCell('-2')).toBe('&#39;-2');
    expect(escapeSeatMatrixExcelCell('@SUM(A1)')).toBe('&#39;@SUM(A1)');
  });

  it('masks raw internal error details and maps network/timeout safely', () => {
    const dict = {
      network: 'Network down',
      timeout: 'Timed out',
      generic: 'Safe fallback',
    };
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SQL syntax error at line 1'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('MATRIX_DB_ERROR'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('relation "admin_seats" does not exist'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Validation failed', {
          validationErrors: [{ field: 'seatCode', message: 'ADMIN.SEAT_MATRIX.INVALID' }],
        }),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('failed', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe('Network down');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Seat is already occupied.'),
        dict,
      ),
    ).toBe('Seat is already occupied.');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.LIMIT.EXCEEDED' }),
        { quotaExceeded: 'Member limit reached' },
      ),
    ).toBe('Member limit reached');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.SUSPENDED' }),
        { subscriptionSuspended: 'Suspended' },
      ),
    ).toBe('Suspended');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.EXPIRED' }),
        { subscriptionExpired: 'Expired' },
      ),
    ).toBe('Expired');
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const keyA = ADMIN_SEAT_MATRIX_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' },
      { resource: 'seat-matrix' },
    );
    const keyB = ADMIN_SEAT_MATRIX_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2', role: 'admin' },
      { resource: 'seat-matrix' },
    );
    expect(keyA).not.toEqual(keyB);
    expect(buildSeatMatrixScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' })).not.toBe(
      buildSeatMatrixScopeKey({ libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1', role: 'admin' }),
    );
  });

  it('maintains EN/HI locale parity including new route/error keys', () => {
    const enKeys = Object.keys(enMessages.ADMIN_SEAT_MATRIX).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_SEAT_MATRIX).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const required of [
      'notFoundTitle',
      'notFoundDescription',
      'notFoundBackToMatrix',
      'errorNetwork',
      'errorTimeout',
      'errorGeneric',
    ]) {
      expect(enKeys).toContain(required);
    }
  });
});
