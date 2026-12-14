import { MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS', () => {
  it('isolates batches and options keys by tenant, branch, and user', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.batches(scopeA)).not.toEqual(
      MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.batches(scopeB),
    );
    expect(MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.options(scopeA)).not.toEqual(
      MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.options(scopeB),
    );
  });
});
