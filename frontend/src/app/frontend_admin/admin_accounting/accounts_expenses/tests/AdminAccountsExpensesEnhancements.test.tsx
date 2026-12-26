import {
  adminAccountsExpensesQueryKeys,
  buildExpensesScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_accounting/accounts_expenses/config/admin_accounts_expenses.url_config';
import en from '@/app/frontend_admin/admin_accounting/accounts_expenses/locales/admin_accounts_expenses_en.json';
import hi from '@/app/frontend_admin/admin_accounting/accounts_expenses/locales/admin_accounts_expenses_hi.json';
import { escapeExpenseExcelCell } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesSpreadsheet';
import { resolveAdminAccountsExpensesErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/resolveAdminAccountsExpensesErrorMessage';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { AdminAccountsExpensesKpiSection } from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesKpiSection';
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

  it('hides the All Time badge in Hindi locale and shows non-default period badges', () => {
    const sample = [
      {
        id: 1,
        date: '2026-11-01',
        category: 'Electricity' as const,
        description: 'Power bill',
        amount: 250000,
        paidBy: 'Admin',
        mode: 'upi' as const,
        notes: '',
        isPettyCashRequest: false,
        status: 'APPROVED' as const,
      },
    ];
    const { rerender } = render(
      <NextIntlClientProvider locale="hi-IN" messages={hi}>
        <AdminAccountsExpensesKpiSection expenses={sample} visibleExpenses={sample} timeRangeLabel="सभी समय" />
      </NextIntlClientProvider>,
    );
    expect(screen.queryByText('सभी समय')).not.toBeInTheDocument();

    rerender(
      <NextIntlClientProvider locale="hi-IN" messages={hi}>
        <AdminAccountsExpensesKpiSection expenses={sample} visibleExpenses={sample} timeRangeLabel="इस महीने" />
      </NextIntlClientProvider>,
    );
    expect(screen.getAllByText('इस महीने').length).toBeGreaterThanOrEqual(2);
  });

  it('AD-U25-B16: preserves custom BE expense category names and persisted colors without collapsing to Miscellaneous', async () => {
    const { normalizeBackendExpenseRow } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_expenses/api/admin_accounts_expenses.api'
    );
    const { AdminAccountsExpensesFilterSection } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpensesFilterSection'
    );
    const normalized = normalizeBackendExpenseRow({
      id: 'exp-custom-1',
      expenseDate: '2026-12-10',
      categoryId: 'cat-1',
      categoryName: 'Generator Fuel',
      categoryColor: '#10b981',
      description: 'Diesel refill',
      amountMinor: '150000',
      paidBy: 'Satyam',
      mode: 'CASH',
      status: 'APPROVED',
    }, 0);
    expect(normalized?.expense.category).toBe('Generator Fuel');
    expect(normalized?.expense.categoryId).toBe('cat-1');
    expect(normalized?.expense.categoryColor).toBe('#10b981');

    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <AdminAccountsExpensesFilterSection
          value="Generator Fuel"
          categoryOptions={[{ id: 'cat-1', name: 'Generator Fuel', color: '#10b981' }]}
          onChange={() => {}}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole('option', { name: 'Generator Fuel' })).toBeInTheDocument();
  });

  it('AD-U25-B09: formats currency-aware auto-approval limits and empty KPI totals for non-INR branches', async () => {
    const { resolveExpenseAutoApprovalLimitMinor } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_expenses/constants/admin_accounts_expenses.constants'
    );
    const { formatGroupedExpenseTotals } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency'
    );
    expect(resolveExpenseAutoApprovalLimitMinor('INR')).toBe(200_000);
    expect(resolveExpenseAutoApprovalLimitMinor('USD')).toBe(2_500);
    expect(resolveExpenseAutoApprovalLimitMinor('EUR')).toBe(2_500);
    expect(resolveExpenseAutoApprovalLimitMinor('CHF')).toBe(0);
    expect(formatGroupedExpenseTotals([], 'en-US', 'USD')).toBe('$0.00');
    expect(en.ADMIN_ACCOUNTING.EXPENSE_ADD.CURRENCY).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTING.EXPENSE_ADD.CURRENCY).toBeTruthy();
    expect(en.ADMIN_ACCOUNTING.EXPENSE_ADD.APPROVAL_GOVERNANCE_TITLE).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTING.EXPENSE_ADD.APPROVAL_GOVERNANCE_TITLE).toBeTruthy();
  });

  it('Unit 2 audit: enforces BE DTO length parity in Zod form schema and EN/HI parity for new UI keys', async () => {
    const { createAdminAccountingExpenseFormSchema } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas'
    );
    const schema = createAdminAccountingExpenseFormSchema((key) => en.ADMIN_ACCOUNTING.EXPENSE_ADD[key]);
    const base = {
      date: '2026-12-26', category: 'Electricity', description: 'Valid bill', amount: 500,
      paidBy: 'Admin', mode: 'cash' as const, notes: '',
    };
    expect(schema.safeParse({ ...base, category: 'A' }).success).toBe(false);
    expect(schema.safeParse({ ...base, description: 'Hi' }).success).toBe(false);
    expect(schema.safeParse({ ...base, description: 'x'.repeat(256) }).success).toBe(false);
    expect(schema.safeParse({ ...base, paidBy: 'X' }).success).toBe(false);
    expect(schema.safeParse({ ...base, notes: 'x'.repeat(2001) }).success).toBe(false);
    expect(schema.safeParse(base).success).toBe(true);

    for (const key of [
      'SEARCH_LABEL', 'DATE_RANGE_LABEL', 'EXPORT_CSV', 'EXPORT_EXCEL',
      'PETTY_CASH_BADGE', 'REASON_PREFIX', 'PREVIOUS_PAGE', 'NEXT_PAGE',
      'ATTACHED_QUOTATION_LABEL', 'CATEGORY_MODAL_TRIGGER', 'CATEGORY_MODAL_TITLE',
      'VOUCHER_MODAL_TITLE', 'VOUCHER_PRINT', 'VOUCHER_CLOSE',
    ] as const) {
      expect(en.ADMIN_ACCOUNTING.EXPENSES[key]).toBeTruthy();
      expect(hi.ADMIN_ACCOUNTING.EXPENSES[key]).toBeTruthy();
    }
  });
});
