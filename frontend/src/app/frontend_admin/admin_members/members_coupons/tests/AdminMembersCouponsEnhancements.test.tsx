import {
  ADMIN_COUPONS_QUERY_KEYS,
  buildCouponsScopeKey,
} from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_members/members_coupons/config/admin_members_coupons.url_config';
import enMessages from '@/app/frontend_admin/admin_members/members_coupons/locales/admin_members_coupons_en.json';
import hiMessages from '@/app/frontend_admin/admin_members/members_coupons/locales/admin_members_coupons_hi.json';
import { escapeCouponHtml } from '@/app/frontend_admin/admin_members/members_coupons/utils/adminMembersCouponsCsvExcel';
import { resolveAdminMembersCouponsErrorMessage } from '@/app/frontend_admin/admin_members/members_coupons/utils/resolveAdminMembersCouponsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

const tEn = (key: string) => {
  const value = (enMessages.ADMIN_COUPONS as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : key;
};

describe('Unit 7 — members_coupons enhancements & regressions', () => {
  it('exports strictly _ROUTES and _API from url_config (Rule 11)', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_MEMBERS_COUPONS_API',
      'ADMIN_MEMBERS_COUPONS_ROUTES',
    ]);
  });

  it('escapes all 5 HTML entities in escapeCouponHtml', () => {
    expect(escapeCouponHtml(`& < > " '`)).toBe('&amp; &lt; &gt; &quot; &#39;');
  });

  it('masks raw network, timeout, 5xx, and internal backend error codes', () => {
    expect(resolveAdminMembersCouponsErrorMessage(new Error('Failed to fetch'), tEn)).toBe(
      enMessages.ADMIN_COUPONS.ERRORS_NETWORK,
    );
    const abortErr = new Error('timed out');
    abortErr.name = 'AbortError';
    expect(resolveAdminMembersCouponsErrorMessage(abortErr, tEn)).toBe(
      enMessages.ADMIN_COUPONS.ERRORS_TIMEOUT,
    );
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('DB_COUPON_FAIL: stack', { statusCode: 500 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_COUPONS.LOAD_FAILED);
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('COUPON_SCOPE_DENIED', { statusCode: 403 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_COUPONS.LOAD_FAILED);
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('Coupon code already exists.', { statusCode: 409 }),
        tEn,
      ),
    ).toBe('Coupon code already exists.');
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('upstream timeout', { statusCode: 504 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_COUPONS.ERRORS_TIMEOUT);
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('socket hang up', { errorCode: 'NETWORK_ERROR' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_COUPONS.ERRORS_NETWORK);
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('relation "admin_coupons" does not exist', { statusCode: 400 }),
        tEn,
        'CREATE_FAILED',
      ),
    ).toBe(enMessages.ADMIN_COUPONS.CREATE_FAILED);
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('duplicate key violates constraint', { statusCode: 409 }),
        tEn,
        'UPDATE_FAILED',
      ),
    ).toBe(enMessages.ADMIN_COUPONS.UPDATE_FAILED);
    expect(
      resolveAdminMembersCouponsErrorMessage(
        new ApiResponseError('QueryFailedError: syntax error', { statusCode: 400 }),
        tEn,
        'DELETE_FAILED',
      ),
    ).toBe(enMessages.ADMIN_COUPONS.DELETE_FAILED);
  });

  it('isolates query keys by userId and role while preserving backward-compatible base shape', () => {
    expect(ADMIN_COUPONS_QUERY_KEYS.list({ branchId: 'all' }, { mode: 'live' })).toEqual([
      'admin_coupons',
      'list',
      { libraryId: null, branchId: 'all' },
      { mode: 'live' },
    ]);
    expect(
      buildCouponsScopeKey({ libraryId: 'lib-1', branchId: 'all', userId: 'u1', role: 'admin' }),
    ).not.toBe(
      buildCouponsScopeKey({ libraryId: 'lib-1', branchId: 'all', userId: 'u2', role: 'library_owner' }),
    );
    expect(
      ADMIN_COUPONS_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'all', userId: 'u1', role: 'admin' }, { mode: 'live' }),
    ).toEqual([
      'admin_coupons',
      'list',
      { libraryId: 'lib-1', branchId: 'all', userId: 'u1', role: 'admin' },
      { mode: 'live' },
    ]);
  });

  it('keeps EN and HI ADMIN_COUPONS locale key sets in 1:1 parity', () => {
    expect(Object.keys(hiMessages.ADMIN_COUPONS).sort()).toEqual(
      Object.keys(enMessages.ADMIN_COUPONS).sort(),
    );
    expect(enMessages.ADMIN_COUPONS.CREATE_FAILED).toBeTruthy();
    expect(hiMessages.ADMIN_COUPONS.CREATE_FAILED).toBeTruthy();
    expect(enMessages.ADMIN_COUPONS.UPDATE_FAILED).toBeTruthy();
    expect(hiMessages.ADMIN_COUPONS.UPDATE_FAILED).toBeTruthy();
    expect(enMessages.ADMIN_COUPONS.DELETE_FAILED).toBeTruthy();
    expect(hiMessages.ADMIN_COUPONS.DELETE_FAILED).toBeTruthy();
  });
});
