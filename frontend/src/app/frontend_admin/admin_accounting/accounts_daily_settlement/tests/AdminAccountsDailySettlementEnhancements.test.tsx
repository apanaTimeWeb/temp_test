import {
  adminAccountsDailySettlementKeys,
  buildDailySettlementScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/config/admin_accounts_daily_settlement.url_config';
import en from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/locales/admin_accounts_daily_settlement_en.json';
import hi from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/locales/admin_accounts_daily_settlement_hi.json';
import { escapeSettlementExcelCell } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementCsvExcel';
import { resolveAdminAccountsDailySettlementErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/resolveAdminAccountsDailySettlementErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('accounts_daily_settlement enhancements & security regressions', () => {
  it('strictly exports only ROUTES and API from url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API',
      'ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES',
    ]);
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.root).toBe('/admin/admin_accounting/accounts_daily_settlement');
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.list).toBe('/api/v1/admin/accounts/daily-settlements');
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.approve('s/1')).toBe(
      '/api/v1/admin/accounts/daily-settlements/s%2F1/approve',
    );
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.flagDiscrepancy('s/1')).toBe(
      '/api/v1/admin/accounts/daily-settlements/s%2F1/flag-discrepancy',
    );
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection while keeping signed decimals', () => {
    expect(escapeSettlementExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeSettlementExcelCell('+cmd|"/C calc"')).toBe('&#39;+cmd|&quot;/C calc&quot;');
    expect(escapeSettlementExcelCell('<script>"\'&')).toBe('&lt;script&gt;&quot;&#39;&amp;');
    expect(escapeSettlementExcelCell('-125.50')).toBe('-125.50');
    expect(escapeSettlementExcelCell(-500)).toBe('-500');
  });

  it('masks raw internal, SQL, Prisma, and stack error messages safely', () => {
    const msgs = { network: 'NET_ERR', timeout: 'TIME_ERR', generic: 'GEN_ERR' };
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SELECT * FROM settlements', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        msgs,
      ),
    ).toBe('NET_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('Settlement already verified.', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('Settlement already verified.');
    expect(resolveAdminAccountsDailySettlementErrorMessage(new Error('Failed to fetch'), msgs)).toBe('NET_ERR');
  });

  it('isolates query keys and scope keys across tenant, branch, user, and role', () => {
    const k1 = buildDailySettlementScopeKey({ tenantId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    const k2 = buildDailySettlementScopeKey({ tenantId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'LIBRARY_OWNER' });
    const k3 = buildDailySettlementScopeKey({ tenantId: 'lib-2', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
    expect(
      adminAccountsDailySettlementKeys.list({ tenantId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' }),
    ).not.toEqual(
      adminAccountsDailySettlementKeys.list({ tenantId: 'lib-1', branchId: 'b-2', userId: 'u-1', role: 'ADMIN' }),
    );
  });

  it('keeps EN and HI locale parity for new settlement error keys', () => {
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_NETWORK).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_NETWORK).toBeTruthy();
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_TIMEOUT).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_TIMEOUT).toBeTruthy();
  });
});
