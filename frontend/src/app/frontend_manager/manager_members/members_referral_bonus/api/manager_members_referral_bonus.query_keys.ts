import type { ManagerMembersReferralBonusTenantScope } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager referral bonus.
 * Isolates referral bonus records and candidate member lists per tenant/branch/user.
 */
export const MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS = {
  all: (scope: ManagerMembersReferralBonusTenantScope = {}) =>
    ['manager', 'members', 'referral_bonus', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  list: (scope: ManagerMembersReferralBonusTenantScope = {}) =>
    [...MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.all(scope), 'list'] as const,
  candidates: (scope: ManagerMembersReferralBonusTenantScope = {}) =>
    [...MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.all(scope), 'candidates'] as const,
} as const;
