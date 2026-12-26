import {
  ADMIN_FINANCE_REFUNDS_QUERY_KEYS,
  buildFinanceRefundsScopeKey,
} from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_refunds/config/admin_finance_refunds.url_config';
import en from '@/app/frontend_admin/admin_finance/finance_refunds/locales/admin_finance_refunds_en.json';
import hi from '@/app/frontend_admin/admin_finance/finance_refunds/locales/admin_finance_refunds_hi.json';
import { escapeRefundExcelCell } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsCsvExcel';
import { resolveAdminFinanceRefundsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/resolveAdminFinanceRefundsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_finance_refunds enhancements & security regressions', () => {
  it('strictly exports only ROUTES and API from url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_FINANCE_REFUNDS_API',
      'ADMIN_FINANCE_REFUNDS_ROUTES',
    ]);
    expect(urlConfig.ADMIN_FINANCE_REFUNDS_ROUTES.ROOT).toBe('/admin/admin_finance/finance_refunds');
    expect(urlConfig.ADMIN_FINANCE_REFUNDS_API.LIST).toBe('/api/v1/admin/finance/refunds');
    expect(urlConfig.ADMIN_FINANCE_REFUNDS_API.UPDATE_STATUS('ref/1')).toBe(
      '/api/v1/admin/finance/refunds/ref%2F1/status',
    );
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection', () => {
    expect(escapeRefundExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeRefundExcelCell('+cmd|"/C calc"')).toBe('&#39;+cmd|&quot;/C calc&quot;');
    expect(escapeRefundExcelCell('<script>"\'&')).toBe('&lt;script&gt;&quot;&#39;&amp;');
    expect(escapeRefundExcelCell(-250)).toBe('-250');
    expect(escapeRefundExcelCell(1500)).toBe('1500');
  });

  it('masks raw internal, SQL, Prisma, and stack error messages safely', () => {
    const msgs = { network: 'NET_ERR', timeout: 'TIME_ERR', generic: 'GEN_ERR' };
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SELECT * FROM refunds', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        msgs,
      ),
    ).toBe('NET_ERR');
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('Refund already processed.', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('Refund already processed.');
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('Upstream timeout', { statusCode: 504 }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('ADMIN.FINANCE.REFUNDS.CONFLICT', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('violates foreign key constraint', { statusCode: 400 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminFinanceRefundsErrorMessage(
        new ApiResponseError('Any friendly 500 text', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(resolveAdminFinanceRefundsErrorMessage(new Error('Failed to fetch'), msgs)).toBe('NET_ERR');
  });

  it('isolates query keys and scope keys across tenant, branch, user, and role', () => {
    const k1 = buildFinanceRefundsScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    const k2 = buildFinanceRefundsScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'LIBRARY_OWNER' });
    const k3 = buildFinanceRefundsScopeKey({ libraryId: 'lib-2', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
    expect(
      ADMIN_FINANCE_REFUNDS_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' }),
    ).not.toEqual(
      ADMIN_FINANCE_REFUNDS_QUERY_KEYS.list({ libraryId: 'lib-1', branchId: 'b-2', userId: 'u-1', role: 'ADMIN' }),
    );
  });

  it('keeps EN and HI locale parity for new refund keys', () => {
    const requiredKeys = [
      'LOADING_REFUNDS',
      'REFUND_ERROR_NETWORK',
      'REFUND_ERROR_TIMEOUT',
      'REFUND_ERROR_GENERIC',
      'REFUND_APPROVE_SUCCESS',
      'REFUND_APPROVE_ERROR',
      'REFUND_REJECT_SUCCESS',
      'REFUND_REJECT_ERROR',
      'REFUND_DISBURSE_SUCCESS',
      'REFUND_DISBURSE_ERROR',
    ] as const;
    for (const key of requiredKeys) {
      expect(en.ADMIN_FINANCE_LEDGER_PAGES[key]).toBeTruthy();
      expect(hi.ADMIN_FINANCE_LEDGER_PAGES[key]).toBeTruthy();
    }
  });
});
