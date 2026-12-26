import {
  ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS,
  buildSecurityDepositsScopeKey,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_security_deposits/config/admin_finance_security_deposits.url_config';
import en from '@/app/frontend_admin/admin_finance/finance_security_deposits/locales/admin_finance_security_deposits_en.json';
import hi from '@/app/frontend_admin/admin_finance/finance_security_deposits/locales/admin_finance_security_deposits_hi.json';
import { escapeSecurityDepositCsvCell } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsExports';
import { resolveAdminFinanceSecurityDepositsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/resolveAdminFinanceSecurityDepositsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_finance_security_deposits enhancements & security regressions', () => {
  it('strictly exports only ROUTES and API from url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_FINANCE_SECURITY_DEPOSITS_API',
      'ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES',
    ]);
    expect(urlConfig.ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES.ROOT).toBe('/admin/admin_finance/finance_security_deposits');
    expect(urlConfig.ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST).toBe('/api/v1/admin/finance/security-deposits');
    expect(urlConfig.ADMIN_FINANCE_SECURITY_DEPOSITS_API.SETTLE('dep/1')).toBe(
      '/api/v1/admin/finance/security-deposits/dep%2F1/settle',
    );
  });

  it('neutralizes CSV formula injection while preserving finite numbers', () => {
    expect(escapeSecurityDepositCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeSecurityDepositCsvCell('+cmd|"/C calc"')).toBe('"\'+cmd|""/C calc"""');
    expect(escapeSecurityDepositCsvCell(-150)).toBe('"-150"');
    expect(escapeSecurityDepositCsvCell(2000)).toBe('"2000"');
  });

  it('masks raw internal, SQL, Prisma, and stack error messages safely', () => {
    const msgs = { network: 'NET_ERR', timeout: 'TIME_ERR', generic: 'GEN_ERR' };
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SELECT * FROM deposits', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        msgs,
      ),
    ).toBe('NET_ERR');
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('Deposit already refunded.', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('Deposit already refunded.');
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('Upstream timeout', { statusCode: 504 }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('ADMIN.FINANCE.DEPOSITS.CONFLICT', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('violates foreign key constraint', { statusCode: 400 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceSecurityDepositsErrorMessage(
        new ApiResponseError('Any friendly 500 text', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(resolveAdminFinanceSecurityDepositsErrorMessage(new Error('Failed to fetch'), msgs)).toBe('NET_ERR');
  });

  it('isolates query keys and scope keys across tenant, branch, user, and role', () => {
    const k1 = buildSecurityDepositsScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    const k2 = buildSecurityDepositsScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'LIBRARY_OWNER' });
    const k3 = buildSecurityDepositsScopeKey({ libraryId: 'lib-2', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
    expect(
      ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' }),
    ).not.toEqual(
      ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'b-2', userId: 'u-1', role: 'ADMIN' }),
    );
  });

  it('keeps EN and HI locale parity for new security-deposit error keys', () => {
    expect(en.ADMIN_FINANCE_SECURITY_DEPOSITS.ERROR_NETWORK).toBeTruthy();
    expect(hi.ADMIN_FINANCE_SECURITY_DEPOSITS.ERROR_NETWORK).toBeTruthy();
    expect(en.ADMIN_FINANCE_SECURITY_DEPOSITS.ERROR_TIMEOUT).toBeTruthy();
    expect(hi.ADMIN_FINANCE_SECURITY_DEPOSITS.ERROR_TIMEOUT).toBeTruthy();
  });
});
