'use client';

import { fetchManagerReferralBonusMembers } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.query_keys';
import type { ManagerMembersReferralBonusTenantScope } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope + modal open state -> TanStack Query v5 member candidates -> Add Referral modal. */

/** Manages candidate student options for the Add Referral modal via TanStack Query v5. */
export function useManagerMembersReferralBonusCandidates(
  isOpen: boolean,
  scope: ManagerMembersReferralBonusTenantScope = {},
) {
  const tErrors = useTranslations('manager.manager_referral_bonus.errors');
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const query = useQuery({
    queryKey: MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.candidates(tenantScope),
    enabled: isOpen,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerReferralBonusMembers();
      if (!res.success || !res.data) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'referral-candidates-error' });
        throw new Error(msg);
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? (res.data as { items: unknown[] }).items
          : [];
      return rows.map((raw) => {
        const r = raw as Record<string, unknown>;
        return {
          id: String(r.memberCode ?? r.id ?? ''),
          memberUuid: typeof r.id === 'string' ? r.id : '',
          name: String(r.name ?? 'Member'),
          phone: String(r.phone ?? ''),
          seat: typeof r.seatCode === 'string' ? r.seatCode : typeof r.seat === 'string' ? r.seat : undefined,
          status: String(r.status ?? 'Active'),
        };
      });
    },
  });

  return query.data ?? [];
}
