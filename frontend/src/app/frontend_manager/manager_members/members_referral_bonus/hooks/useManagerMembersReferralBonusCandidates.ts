'use client';

import { fetchManagerReferralBonusMembers } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.query_keys';
import type { ManagerMembersReferralBonusTenantScope } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { logger } from '@/lib/logger';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: Tenant scope + modal open state -> TanStack Query v5 member candidates -> Add Referral modal. */

/** Manages candidate student options for the Add Referral modal via TanStack Query v5. */
export function useManagerMembersReferralBonusCandidates(
  isOpen: boolean,
  scope: ManagerMembersReferralBonusTenantScope = {},
  search = '',
) {
  const tErrors = useTranslations('manager.manager_referral_bonus.errors');
  const trimmedSearch = search.trim();
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const query = useQuery({
    queryKey: [...MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.candidates(tenantScope), trimmedSearch],
    enabled: isOpen,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerReferralBonusMembers(trimmedSearch || undefined);
      if (!res.success || !res.data) {
        logger.warn('Failed to load referral candidate members', { status: !res.success ? res.statusCode : undefined });
        toast.error(tErrors('LOAD_FAILED'), { id: 'referral-candidates-error' });
        throw Object.assign(new Error('LOAD_FAILED'), { status: !res.success ? res.statusCode : undefined });
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? (res.data as { items: unknown[] }).items
          : [];
      return rows.map((raw) => {
        const r = raw as Record<string, unknown>;
        const feeMinorRaw = r.monthlyFeeMinor;
        const feeFromMinor =
          typeof feeMinorRaw === 'number'
            ? feeMinorRaw / 100
            : typeof feeMinorRaw === 'string' && /^\d+$/.test(feeMinorRaw)
              ? Number(BigInt(feeMinorRaw)) / 100
              : 0;
        const directFee = typeof r.monthlyFee === 'number' && Number.isFinite(r.monthlyFee) ? r.monthlyFee : 0;
        return {
          id: String(r.memberCode ?? r.id ?? ''),
          memberUuid: typeof r.id === 'string' ? r.id : '',
          name: String(r.name ?? 'Member'),
          phone: String(r.phone ?? ''),
          seat: typeof r.seatCode === 'string' ? r.seatCode : typeof r.seat === 'string' ? r.seat : undefined,
          status: String(r.status ?? 'Active'),
          planName: typeof r.planName === 'string' && r.planName.trim() ? r.planName.trim() : undefined,
          expiryDate: typeof r.expiryDate === 'string' && r.expiryDate.trim() ? r.expiryDate.slice(0, 10) : undefined,
          monthlyFee: directFee > 0 ? directFee : feeFromMinor,
        };
      });
    },
  });

  return query.data ?? [];
}
