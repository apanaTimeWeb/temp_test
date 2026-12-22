import {
  adminAccountsExpensesQueryKeys,
  buildExpensesScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_accounting/accounts_expenses/config/admin_accounts_expenses.url_config';
import en from '@/app/frontend_admin/admin_accounting/accounts_expenses/locales/admin_accounts_expenses_en.json';
import hi from '@/app/frontend_admin/admin_accounting/accounts_expenses/locales/admin_accounts_expenses_hi.json';
import { escapeExpenseExcelCell } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesSpreadsheet';
import { resolveAdminAccountsExpensesErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/resolveAdminAccountsExpensesErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

describe('accounts_expenses enhancements & security regressions', () => {
  it('strictly exports only ROUTES and API from url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_ACCOUNTS_EXPENSES_API',
      'ADMIN_ACCOUNTS_EXPENSES_ROUTES',
    ]);
    expect(urlConfig.ADMIN_ACCOUNTS_EXPENSES_ROUTES.route).toBe('/admin/admin_accounting/accounts_expenses');
    expect(urlConfig.ADMIN_ACCOUNTS_EXPENSES_API.LIST).toBe('/api/v1/admin/accounting/expenses');
    expect(urlConfig.ADMIN_ACCOUNTS_EXPENSES_API.CATEGORIES).toBe('/api/v1/admin/accounting/expenses/categories');
    expect(urlConfig.ADMIN_ACCOUNTS_EXPENSES_API.APPROVAL('e/1')).toBe(
      '/api/v1/admin/accounting/expenses/e%2F1/approval',
    );
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection', () => {
    expect(escapeExpenseExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeExpenseExcelCell('+cmd|"/C calc"')).toBe('&#39;+cmd|&quot;/C calc&quot;');
    expect(escapeExpenseExcelCell('<script>"\'&')).toBe('&lt;script&gt;&quot;&#39;&amp;');
    expect(escapeExpenseExcelCell(-150)).toBe('-150');
    expect(escapeExpenseExcelCell(2400)).toBe('2400');
  });

  it('masks raw internal, SQL, Prisma, and stack error messages safely', () => {
    const msgs = { network: 'NET_ERR', timeout: 'TIME_ERR', generic: 'GEN_ERR' };
    expect(
      resolveAdminAccountsExpensesErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SELECT * FROM expenses', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminAccountsExpensesErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminAccountsExpensesErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        msgs,
      ),
    ).toBe('NET_ERR');
    expect(
      resolveAdminAccountsExpensesErrorMessage(
        new ApiResponseError('Expense already approved.', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('Expense already approved.');
    expect(resolveAdminAccountsExpensesErrorMessage(new Error('Failed to fetch'), msgs)).toBe('NET_ERR');
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const k1 = buildExpensesScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    const k2 = buildExpensesScopeKey({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'LIBRARY_OWNER' });
    const k3 = buildExpensesScopeKey({ libraryId: 'lib-2', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
    expect(
      adminAccountsExpensesQueryKeys.list({ libraryId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' }),
    ).not.toEqual(
      adminAccountsExpensesQueryKeys.list({ libraryId: 'lib-1', branchId: 'b-2', userId: 'u-1', role: 'ADMIN' }),
    );
  });

  it('keeps EN and HI locale parity for new expense error keys', () => {
    expect(en.ADMIN_ACCOUNTING.EXPENSES.ERROR_NETWORK).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTING.EXPENSES.ERROR_NETWORK).toBeTruthy();
    expect(en.ADMIN_ACCOUNTING.EXPENSES.ERROR_TIMEOUT).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTING.EXPENSES.ERROR_TIMEOUT).toBeTruthy();
  });
});
