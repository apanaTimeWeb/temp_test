import { MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS', () => {
  it('isolates referral list and candidates keys by tenantId, branchId, and userId', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(scopeA)).not.toEqual(
      MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(scopeB),
    );
    expect(MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.candidates(scopeA)).not.toEqual(
      MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.candidates(scopeB),
    );
  });
});
