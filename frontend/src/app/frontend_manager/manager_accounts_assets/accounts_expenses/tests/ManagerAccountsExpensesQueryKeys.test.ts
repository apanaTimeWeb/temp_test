import { MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS', () => {
  it('scopes list and branchInfo keys by libraryId', () => {
    const k1 = MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.list('lib-1', { category: 'Utilities' });
    const k2 = MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.list('lib-2', { category: 'Utilities' });
    const b1 = MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.branchInfo('lib-1');
    const k3 = MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(b1).toEqual(['manager', 'accounts_assets', 'expenses', 'branch_info', 'lib-1']);
  });
});
