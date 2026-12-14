import { MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/api/manager_finance_auto_suspend.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS', () => {
  it('scopes list keys by libraryId and filters', () => {
    const k1 = MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.list('lib-1', { status: 'suspended' });
    const k2 = MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.list('lib-2', { status: 'suspended' });
    const k3 = MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.list(undefined);

    expect(k1).not.toEqual(k2);
    expect(k1[4]).toBe('lib-1');
    expect(k3[4]).toBe('active');
    expect(MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all).toEqual(['manager', 'finance', 'auto_suspend']);
  });
});
