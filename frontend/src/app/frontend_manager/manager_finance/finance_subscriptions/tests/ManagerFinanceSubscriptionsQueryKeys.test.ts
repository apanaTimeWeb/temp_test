import { MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS', () => {
  it('isolates subscription list keys by tenantId, branchId, and userId', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.list(scopeA)).not.toEqual(
      MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.list(scopeB),
    );
  });
});
