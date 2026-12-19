'use client';

import {
  approveManagerReferralBonus,
  createManagerReferralBonus,
  deleteManagerReferralBonus,
  fetchManagerReferralBonuses,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.query_keys';
import type {
  ManagerMembersReferralBonusTenantScope,
  ReferralRow,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope -> TanStack Query v5 referrals list -> retry-safe approve/create/delete mutations. */

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

function toBonusMinor(row: ReferralRow): number {
  if (typeof row.bonusMinor === 'number' && Number.isFinite(row.bonusMinor)) {
    return Math.max(100, Math.round(row.bonusMinor));
  }
  const parsedRupees = parseFloat(String(row.bonus ?? '').replace(/[^0-9.]/g, ''));
  return Math.max(100, Math.round((Number.isFinite(parsedRupees) ? parsedRupees : 500) * 100));
}

/** Manages live referral bonus records and approve/create/delete mutations via TanStack Query v5. */
export function useManagerMembersReferralBonusData(scope: ManagerMembersReferralBonusTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_referral_bonus.errors');
  const queryClient = useQueryClient();
  const approveKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const listKey = MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(tenantScope);

  const referralsQuery = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<ReferralRow[]> => {
      const res = await fetchManagerReferralBonuses();
      if (!res.success) {
        logger.warn('Failed to load referral bonus records', { status: res.statusCode, code: res.errorCode });
        toast.error(tErrors('LOAD_FAILED'), { id: 'referral-load-error' });
        throw Object.assign(new Error('LOAD_FAILED'), { status: res.statusCode });
      }
      return parseArrayPayload(res.data) as ReferralRow[];
    },
  });

  const updateRecords = useCallback(
    (updater: SetStateAction<ReferralRow[]>) => {
      queryClient.setQueryData<ReferralRow[]>(listKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    [queryClient, listKey],
  );

  const onMutationError = (err: unknown, context: string, key: 'APPROVE_FAILED' | 'CREATE_FAILED' | 'DELETE_FAILED', id: string) => {
    const status = typeof err === 'object' && err !== null && 'status' in err ? err.status : undefined;
    logger.warn(context, { status });
    toast.error(tErrors(key), { id });
  };

  const approveMutation = useMutation({
    mutationFn: async (input: { id: string; redeemAmountMinor?: number; method?: string; notes?: string }) => {
      const res = await approveManagerReferralBonus(input.id, (approveKeyRef.current ??= createIdempotencyKey()), {
        redeemAmountMinor: input.redeemAmountMinor,
        method: input.method,
        notes: input.notes,
      });
      if (!res.success) throw Object.assign(new Error('APPROVE_FAILED'), { status: res.statusCode });
      return res.data;
    },
    onSuccess: async () => { approveKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: listKey }); },
    onError: (err) => onMutationError(err, 'Failed to approve referral bonus', 'APPROVE_FAILED', 'referral-approve-error'),
  });

  const createMutation = useMutation({
    mutationFn: async (newRow: ReferralRow) => {
      const res = await createManagerReferralBonus(
        { referrerMemberId: newRow.referrerMemberId ?? newRow.referrer, referredMemberName: newRow.referred, bonusMinor: toBonusMinor(newRow) },
        (createKeyRef.current ??= createIdempotencyKey()),
      );
      if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
        throw Object.assign(new Error('CREATE_FAILED'), { status: !res.success ? res.statusCode : undefined });
      }
      return String(res.data.id);
    },
    onSuccess: async () => { createKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: listKey }); },
    onError: (err) => onMutationError(err, 'Failed to create referral bonus', 'CREATE_FAILED', 'referral-add-error'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteManagerReferralBonus(id, (deleteKeyRef.current ??= createIdempotencyKey()));
      if (!res.success) throw Object.assign(new Error('DELETE_FAILED'), { status: res.statusCode });
      return res.data;
    },
    onSuccess: async () => { deleteKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: listKey }); },
    onError: (err) => onMutationError(err, 'Failed to delete referral bonus', 'DELETE_FAILED', 'referral-delete-error'),
  });

  const approveReferral = useCallback(
    async (id: string, payload?: { redeemAmountMinor?: number; method?: string; notes?: string }): Promise<boolean> =>
      approveMutation.mutateAsync({ id, ...payload }).then(() => true).catch(() => false),
    [approveMutation],
  );

  const createReferral = useCallback(
    async (newRow: ReferralRow): Promise<{ ok: boolean; createdId?: string }> =>
      createMutation.mutateAsync(newRow).then((createdId) => ({ ok: true, createdId })).catch(() => ({ ok: false })),
    [createMutation],
  );

  const deleteReferral = useCallback(
    async (id: string): Promise<boolean> => deleteMutation.mutateAsync(id).then(() => true).catch(() => false),
    [deleteMutation],
  );

  return {
    records: referralsQuery.data ?? [],
    updateRecords,
    setRecords: updateRecords,
    approveReferral,
    createReferral,
    deleteReferral,
    isLoading: referralsQuery.isPending,
    isError: referralsQuery.isError,
    refetch: referralsQuery.refetch,
    isMutating: approveMutation.isPending || createMutation.isPending || deleteMutation.isPending,
  };
}
