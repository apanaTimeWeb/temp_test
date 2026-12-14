'use client';

import {
  approveManagerReferralBonus,
  createManagerReferralBonus,
  fetchManagerReferralBonuses,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.query_keys';
import type {
  ManagerMembersReferralBonusTenantScope,
  ReferralRow,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope -> TanStack Query v5 referrals list -> idempotent approve/create mutations -> cache reconciliation. */

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

/** Manages live referral bonus records and approve/create mutations via TanStack Query v5. */
export function useManagerMembersReferralBonusData(scope: ManagerMembersReferralBonusTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_referral_bonus.errors');
  const queryClient = useQueryClient();
  const approveKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const referralsQuery = useQuery({
    queryKey: MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(tenantScope),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<ReferralRow[]> => {
      const res = await fetchManagerReferralBonuses();
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'referral-load-error' });
        throw new Error(msg);
      }
      return parseArrayPayload(res.data) as ReferralRow[];
    },
  });

  const records = referralsQuery.data ?? [];

  const updateRecords = useCallback(
    (updater: SetStateAction<ReferralRow[]>) => {
      queryClient.setQueryData<ReferralRow[]>(
        MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(tenantScope),
        (prev = []) => (typeof updater === 'function' ? updater(prev) : updater),
      );
    },
    [queryClient, tenantScope],
  );

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const key = approveKeyRef.current ?? createIdempotencyKey();
      approveKeyRef.current = key;
      const res = await approveManagerReferralBonus(id, key);
      if (!res.success) throw new Error(res.message || tErrors('APPROVE_FAILED'));
      return res.data;
    },
    onSuccess: async () => {
      approveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('APPROVE_FAILED'), {
        id: 'referral-approve-error',
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (newRow: ReferralRow) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const res = await createManagerReferralBonus(
        {
          referrerMemberId: (newRow as unknown as { referrerMemberId?: string }).referrerMemberId ?? newRow.referrer,
          referredMemberName: newRow.referred,
          bonusMinor: Math.max(1, Math.round((Number(newRow.bonus) || 100) * 100)),
        },
        key,
      );
      if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
        throw new Error(res.message || tErrors('CREATE_FAILED'));
      }
      return String(res.data.id);
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('CREATE_FAILED'), {
        id: 'referral-add-error',
      });
    },
  });

  const approveReferral = useCallback(
    async (id: string): Promise<boolean> => {
      approveKeyRef.current = createIdempotencyKey();
      return approveMutation.mutateAsync(id).then(() => true).catch(() => false);
    },
    [approveMutation],
  );

  const createReferral = useCallback(
    async (newRow: ReferralRow): Promise<{ ok: boolean; createdId?: string }> => {
      createKeyRef.current = createIdempotencyKey();
      try {
        const createdId = await createMutation.mutateAsync(newRow);
        return { ok: true, createdId };
      } catch {
        return { ok: false };
      }
    },
    [createMutation],
  );

  return {
    records,
    updateRecords,
    setRecords: updateRecords,
    approveReferral,
    createReferral,
    isLoading: referralsQuery.isPending,
    isMutating: approveMutation.isPending || createMutation.isPending,
  };
}
