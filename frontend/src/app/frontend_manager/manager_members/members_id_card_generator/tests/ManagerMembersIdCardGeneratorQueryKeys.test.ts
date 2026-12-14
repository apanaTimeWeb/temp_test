import { MANAGER_STUDENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_STUDENTS_QUERY_KEYS (ID Card Generator)', () => {
  it('isolates list and detail keys by tenantId, branchId, and userId', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_STUDENTS_QUERY_KEYS.list(scopeA)).not.toEqual(MANAGER_STUDENTS_QUERY_KEYS.list(scopeB));
    expect(MANAGER_STUDENTS_QUERY_KEYS.detail('mem-1', scopeA)).not.toEqual(
      MANAGER_STUDENTS_QUERY_KEYS.detail('mem-2', scopeA),
    );
  });
});
