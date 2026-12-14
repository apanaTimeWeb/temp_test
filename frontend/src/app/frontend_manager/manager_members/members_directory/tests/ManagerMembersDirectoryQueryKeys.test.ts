import { MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS', () => {
  it('isolates query keys by tenantId, branchId, userId, and filter params', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    const keyA = MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.list(scopeA, { search: 'Aarav' });
    const keyB = MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.list(scopeB, { search: 'Aarav' });

    expect(keyA).not.toEqual(keyB);
    expect(MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.detail(scopeA, 'mem-1')).not.toEqual(
      MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.detail(scopeA, 'mem-2'),
    );
  });
});
