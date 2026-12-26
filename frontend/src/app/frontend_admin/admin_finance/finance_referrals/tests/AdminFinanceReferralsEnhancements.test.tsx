import {
  ADMIN_FINANCE_REFERRALS_QUERY_KEYS,
  buildFinanceReferralsScopeKey,
} from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_referrals/config/admin_finance_referrals.url_config';
import en from '@/app/frontend_admin/admin_finance/finance_referrals/locales/admin_finance_referrals_en.json';
import hi from '@/app/frontend_admin/admin_finance/finance_referrals/locales/admin_finance_referrals_hi.json';
import { escapeReferralsExcelCell } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsCsvExcel';
import { resolveAdminFinanceReferralsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/resolveAdminFinanceReferralsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_finance_referrals enhancements & security regressions', () => {
  it('strictly exports only ROUTES and API from url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_FINANCE_REFERRALS_API',
      'ADMIN_FINANCE_REFERRALS_ROUTES',
    ]);
    expect(urlConfig.ADMIN_FINANCE_REFERRALS_ROUTES.ROOT).toBe('/admin/admin_finance/finance_referrals');
    expect(urlConfig.ADMIN_FINANCE_REFERRALS_API.LIST).toBe('/api/v1/admin/finance/referrals');
    expect(urlConfig.ADMIN_FINANCE_REFERRALS_API.ISSUE_VOUCHER('ref/1')).toBe(
      '/api/v1/admin/finance/referrals/ref%2F1/vouchers',
    );
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection', () => {
    expect(escapeReferralsExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeReferralsExcelCell('+cmd|"/C calc"')).toBe('&#39;+cmd|&quot;/C calc&quot;');
    expect(escapeReferralsExcelCell('<script>"\'&')).toBe('&lt;script&gt;&quot;&#39;&amp;');
    expect(escapeReferralsExcelCell(-500)).toBe('-500');
    expect(escapeReferralsExcelCell(1200)).toBe('1200');
  });

  it('masks raw internal, SQL, Prisma, and stack error messages safely', () => {
    const msgs = { network: 'NET_ERR', timeout: 'TIME_ERR', generic: 'GEN_ERR' };
    expect(
      resolveAdminFinanceReferralsErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SELECT * FROM referrals', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceReferralsErrorMessage(
        new ApiResponseError('Unexpected server error detail', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceReferralsErrorMessage(
        new ApiResponseError('ADMIN.FINANCE_REFERRALS.CONFLICT', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceReferralsErrorMessage(
        new ApiResponseError('Gateway timeout', { statusCode: 504 }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceReferralsErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceReferralsErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        msgs,
      ),
    ).toBe('NET_ERR');
    expect(
      resolveAdminFinanceReferralsErrorMessage(
        new ApiResponseError('Insufficient referral balance.', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('Insufficient referral balance.');
    expect(resolveAdminFinanceReferralsErrorMessage(new Error('Failed to fetch'), msgs)).toBe('NET_ERR');
  });

  it('isolates query keys and scope keys across tenant, branch, user, and role', () => {
    const k1 = buildFinanceReferralsScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    const k2 = buildFinanceReferralsScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'LIBRARY_OWNER' });
    const k3 = buildFinanceReferralsScopeKey({ libraryId: 'lib-2', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
    expect(
      ADMIN_FINANCE_REFERRALS_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' }),
    ).not.toEqual(
      ADMIN_FINANCE_REFERRALS_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'b-2', userId: 'u-1', role: 'ADMIN' }),
    );
  });

  it('keeps EN and HI locale parity and honest credit-note copy for referral keys', () => {
    const requiredKeys = [
      'LOADING_REFERRALS',
      'ERROR_NETWORK',
      'ERROR_TIMEOUT',
      'VOUCHER_DEFAULT_LIBRARY',
      'VOUCHER_WA_OPENED',
      'VOUCHER_WA_MANUAL_NOTICE',
      'VOUCHER_ADJUSTED_FEE',
      'REDEEM_MODE_FEE_DESC',
      'REDEEM_CREDIT_NOTE_DESC',
      'CUSTOM_RANGE_INVALID',
    ] as const;
    for (const key of requiredKeys) {
      expect(en.ADMIN_FINANCE_REFERRALS[key]).toBeTruthy();
      expect(hi.ADMIN_FINANCE_REFERRALS[key]).toBeTruthy();
    }
    expect(en.ADMIN_FINANCE_REFERRALS.REDEEM_MODE_FEE_DESC).toMatch(/manually/i);
    expect(en.ADMIN_FINANCE_REFERRALS.REDEEM_MODE_FEE_DESC).not.toMatch(/automatically/i);
    expect(hi.ADMIN_FINANCE_REFERRALS.REDEEM_MODE_FEE_DESC).toContain('मैन्युअल');
    expect(en.ADMIN_FINANCE_REFERRALS.REDEEM_CREDIT_NOTE_DESC).toMatch(/manually/i);
  });
});
