import { MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS', () => {
  it('isolates student lookup keys by tenantId, branchId, userId, and normalized query', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.lookup('LIB-101', scopeA)).not.toEqual(
      MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.lookup('LIB-101', scopeB),
    );
    expect(MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.lookup(' LIB-101 ', scopeA)).toEqual(
      MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.lookup('lib-101', scopeA),
    );
  });
});
