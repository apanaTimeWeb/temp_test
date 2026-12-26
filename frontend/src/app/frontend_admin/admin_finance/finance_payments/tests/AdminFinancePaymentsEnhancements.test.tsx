import {
  ADMIN_FINANCE_PAYMENTS_API,
  ADMIN_FINANCE_PAYMENTS_ROUTES,
} from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import * as UrlConfig from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import {
  ADMIN_FINANCE_PAYMENTS_QUERY_KEYS,
  buildFinancePaymentsScopeKey,
} from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments.query_keys';
import enMessages from '@/app/frontend_admin/admin_finance/finance_payments/locales/admin_finance_payments_en.json';
import hiMessages from '@/app/frontend_admin/admin_finance/finance_payments/locales/admin_finance_payments_hi.json';
import { escapeFinanceExcelCell } from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsSpreadsheetAndReceipt';
import { resolveAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/resolveAdminFinancePaymentsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('admin_finance_payments audit enhancements', () => {
  it('enforces strict Rule 11 url_config exports (only _ROUTES and _API)', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'ADMIN_FINANCE_PAYMENTS_API',
      'ADMIN_FINANCE_PAYMENTS_ROUTES',
    ]);
    expect(ADMIN_FINANCE_PAYMENTS_ROUTES.ROOT).toBe('/admin/admin_finance/finance_payments');
    expect(ADMIN_FINANCE_PAYMENTS_API.LIST).toBe('/api/v1/admin/finance/payments');
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection while keeping numeric values safe', () => {
    expect(escapeFinanceExcelCell('<script>"x" & \'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;',
    );
    expect(escapeFinanceExcelCell('=CMD|calc')).toBe('&#39;=CMD|calc');
    expect(escapeFinanceExcelCell('+1+1')).toBe('&#39;+1+1');
    expect(escapeFinanceExcelCell('-2')).toBe('&#39;-2');
    expect(escapeFinanceExcelCell('@SUM(A1)')).toBe('&#39;@SUM(A1)');
    expect(escapeFinanceExcelCell(-50)).toBe('-50');
  });

  it('masks raw internal error details and maps network/timeout safely', () => {
    const dict = { network: 'Network down', timeout: 'Timed out', generic: 'Safe fallback' };
    expect(
      resolveAdminFinancePaymentsErrorMessage(new ApiResponseError('PrismaClientKnownRequestError: SQL error'), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminFinancePaymentsErrorMessage(new ApiResponseError('Upstream crash details', { statusCode: 500 }), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminFinancePaymentsErrorMessage(new ApiResponseError('ADMIN.FINANCE_PAYMENTS.CONFLICT', { statusCode: 409 }), dict),
    ).toBe('Safe fallback');
    expect(
      resolveAdminFinancePaymentsErrorMessage(new ApiResponseError('Gateway timeout', { statusCode: 504 }), dict),
    ).toBe('Timed out');
    expect(
      resolveAdminFinancePaymentsErrorMessage(new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }), dict),
    ).toBe('Timed out');
    expect(
      resolveAdminFinancePaymentsErrorMessage(new ApiResponseError('failed', { errorCode: 'NETWORK_ERROR' }), dict),
    ).toBe('Network down');
    expect(resolveAdminFinancePaymentsErrorMessage(new ApiResponseError('Ledger unavailable for branch.'), dict)).toBe(
      'Ledger unavailable for branch.',
    );
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const keyA = ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' },
      { resource: 'payments' },
    );
    const keyB = ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2', role: 'admin' },
      { resource: 'payments' },
    );
    expect(keyA).not.toEqual(keyB);
    expect(buildFinancePaymentsScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' })).not.toBe(
      buildFinancePaymentsScopeKey({ libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1', role: 'admin' }),
    );
  });

  it('maintains EN/HI locale parity including new PAYMENT_ERROR keys', () => {
    const enKeys = Object.keys(enMessages.ADMIN_FINANCE_LEDGER_PAGES).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_FINANCE_LEDGER_PAGES).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const required of ['PAYMENT_ERROR_NETWORK', 'PAYMENT_ERROR_TIMEOUT', 'PAYMENT_ERROR_GENERIC']) {
      expect(enKeys).toContain(required);
    }
  });
});
