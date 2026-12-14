import { MANAGER_MEMBERS_ALUMNI_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_MEMBERS_ALUMNI_QUERY_KEYS', () => {
  it('isolates alumni records and active members keys by tenantId, branchId, and userId', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(scopeA)).not.toEqual(
      MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(scopeB),
    );
    expect(MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.activeMembers(scopeA)).not.toEqual(
      MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.activeMembers(scopeB),
    );
  });
});
