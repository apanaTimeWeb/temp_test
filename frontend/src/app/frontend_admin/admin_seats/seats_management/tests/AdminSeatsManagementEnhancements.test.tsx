import {
  ADMIN_SEATS_MANAGEMENT_API,
  ADMIN_SEATS_MANAGEMENT_ROUTES,
} from '@/app/frontend_admin/admin_seats/seats_management/config/admin_seats_management.url_config';
import * as UrlConfig from '@/app/frontend_admin/admin_seats/seats_management/config/admin_seats_management.url_config';
import {
  ADMIN_SEATS_MANAGEMENT_QUERY_KEYS,
  buildSeatsManagementScopeKey,
} from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.query_keys';
import enMessages from '@/app/frontend_admin/admin_seats/seats_management/locales/admin_seats_management_en.json';
import hiMessages from '@/app/frontend_admin/admin_seats/seats_management/locales/admin_seats_management_hi.json';
import { escapeSeatExcelCell } from '@/app/frontend_admin/admin_seats/seats_management/utils/adminSeatsManagementSpreadsheet';
import { resolveAdminSeatsManagementErrorMessage } from '@/app/frontend_admin/admin_seats/seats_management/utils/resolveAdminSeatsManagementErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_seats_management audit enhancements', () => {
  it('enforces strict Rule 11 url_config exports (only _ROUTES and _API)', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'ADMIN_SEATS_MANAGEMENT_API',
      'ADMIN_SEATS_MANAGEMENT_ROUTES',
    ]);
    expect(ADMIN_SEATS_MANAGEMENT_ROUTES.ROOT).toBe('/admin/admin_seats/seats_management');
    expect(ADMIN_SEATS_MANAGEMENT_API.LIST).toBe('/api/v1/admin/seats');
    expect(ADMIN_SEATS_MANAGEMENT_API.SHIFTS).toBe('/api/v1/admin/seats/shifts');
    expect(ADMIN_SEATS_MANAGEMENT_API.BY_ID('s/1')).toBe('/api/v1/admin/seats/s%2F1');
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection', () => {
    expect(escapeSeatExcelCell('<img src="x" onerror=\'y\' & z>')).toBe(
      '&lt;img src=&quot;x&quot; onerror=&#39;y&#39; &amp; z&gt;',
    );
    expect(escapeSeatExcelCell('=CMD|calc')).toBe('&#39;=CMD|calc');
    expect(escapeSeatExcelCell('+1+1')).toBe('&#39;+1+1');
    expect(escapeSeatExcelCell('-2')).toBe('&#39;-2');
    expect(escapeSeatExcelCell('@SUM(A1)')).toBe('&#39;@SUM(A1)');
  });

  it('masks raw internal error details and maps network/timeout safely', () => {
    const dict = {
      network: 'Network down',
      timeout: 'Timed out',
      generic: 'Safe fallback',
    };
    expect(
      resolveAdminSeatsManagementErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SQL syntax error'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsManagementErrorMessage(
        new ApiResponseError('SEAT_DB_CRASH'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsManagementErrorMessage(
        new ApiResponseError('relation "admin_seats" does not exist'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsManagementErrorMessage(
        new ApiResponseError('Validation failed', {
          validationErrors: [{ field: 'seatCode', message: 'ADMIN.SEAT.INVALID_CODE' }],
        }),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsManagementErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminSeatsManagementErrorMessage(
        new ApiResponseError('failed', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe('Network down');
    expect(
      resolveAdminSeatsManagementErrorMessage(
        new ApiResponseError('Seat code already exists in branch.'),
        dict,
      ),
    ).toBe('Seat code already exists in branch.');
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const keyA = ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.list({
      libraryId: 'lib-1',
      branchId: 'br-1',
      userId: 'u-1',
      role: 'admin',
    });
    const keyB = ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.list({
      libraryId: 'lib-1',
      branchId: 'br-1',
      userId: 'u-2',
      role: 'admin',
    });
    expect(keyA).not.toEqual(keyB);
    expect(buildSeatsManagementScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' })).not.toBe(
      buildSeatsManagementScopeKey({ libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1', role: 'admin' }),
    );
  });

  it('maintains EN/HI locale parity including new route/error keys', () => {
    const enKeys = Object.keys(enMessages.ADMIN_SEATS).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_SEATS).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const required of [
      'notFoundTitle',
      'notFoundDescription',
      'notFoundBackToSeats',
      'errorNetwork',
      'errorTimeout',
      'errorGeneric',
    ]) {
      expect(enKeys).toContain(required);
    }
  });
});
