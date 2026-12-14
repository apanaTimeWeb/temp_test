import { MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS', () => {
  it('isolates branchInfo and options keys across tenants and branches', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.branchInfo(scopeA)).not.toEqual(
      MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.branchInfo(scopeB),
    );
    expect(MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.options(scopeA, 'br-1')).not.toEqual(
      MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.options(scopeA, 'br-2'),
    );
  });
});
