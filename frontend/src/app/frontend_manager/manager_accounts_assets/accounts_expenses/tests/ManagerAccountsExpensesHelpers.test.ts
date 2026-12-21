import {
  ExpensesDomainError,
  resolveExpensesErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesErrorHelpers';
import {
  escapeExpensesCsvCell,
  isExpenseInTimeHorizon,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesHelpers';
import { describe, expect, it } from 'vitest';

describe('ManagerAccountsExpensesHelpers & ErrorHelpers', () => {
  it('places formula-escape apostrophe INSIDE quotes for spreadsheet safety', () => {
    expect(escapeExpensesCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeExpensesCsvCell('+cmd|"/c calc"!A0')).toBe('"\'+cmd|""/c calc""!A0"');
    expect(escapeExpensesCsvCell('-100')).toBe('"\'-100"');
    expect(escapeExpensesCsvCell('@HYPERLINK("x")')).toBe('"\'@HYPERLINK(""x"")"');
    expect(escapeExpensesCsvCell('Broadband "Fiber"')).toBe('"Broadband ""Fiber"""');
  });

  it('filters expenses accurately for custom and all time horizons', () => {
    expect(isExpenseInTimeHorizon('2026-04-12', 'all', '', '')).toBe(true);
    expect(isExpenseInTimeHorizon('2026-04-12', 'custom', '2026-04-10', '2026-04-15')).toBe(true);
    expect(isExpenseInTimeHorizon('2026-04-01', 'custom', '2026-04-10', '2026-04-15')).toBe(false);
    expect(isExpenseInTimeHorizon('2026-04-20', 'custom', '2026-04-10', '2026-04-15')).toBe(false);
    expect(isExpenseInTimeHorizon('not-a-date', 'today', '', '')).toBe(false);
  });

  it('maps domain error codes safely without leaking raw JS messages', () => {
    const t = (key: string) => `t:${key}`;
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('UNAUTHORIZED', 401), t)).toBe('t:UNAUTHORIZED');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('FORBIDDEN', 403), t)).toBe('t:FORBIDDEN');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('TIMEOUT', 0), t)).toBe('t:TIMEOUT');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('NETWORK_ERROR', 0), t)).toBe('t:NETWORK_ERROR');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('INVALID_RESPONSE_SCHEMA', 502), t)).toBe('t:INVALID_RESPONSE');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('ACCOUNTING.EXPENSE.NOT_FOUND', 404), t)).toBe('t:NOT_FOUND');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('ACCOUNTING.EXPENSE.CONFLICT', 409), t)).toBe('t:CONFLICT');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('ACCOUNTING.EXPENSE.VALIDATION_FAILED', 400), t)).toBe('t:VALIDATION_FAILED');
    expect(resolveExpensesErrorMessage(new ExpensesDomainError('ACCOUNTING.EXPENSE.DB_UNAVAILABLE', 503), t)).toBe('t:DB_UNAVAILABLE');
    expect(resolveExpensesErrorMessage(new Error('SQL syntax leak at line 99'), t)).toBe('t:GENERIC_BODY');
  });
});
