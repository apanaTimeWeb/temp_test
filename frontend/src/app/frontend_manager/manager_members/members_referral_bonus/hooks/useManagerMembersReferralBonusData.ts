'use client';
import {
  approveManagerReferralBonus, createManagerReferralBonus, deleteManagerReferralBonus,
  fetchManagerReferralBonuses, reverseManagerReferralVoucher,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.api';
import { MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_referral_bonus/api/manager_members_referral_bonus.query_keys';
import type { ManagerMembersReferralBonusTenantScope, ReferralRow } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { nextReferralIdempotencyKey, resolveReferralErrorKey, resolveSafeReferralErrorMessage } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusFormatting';
import { parseReferralRupeesToMinor } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusMoney';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: Tenant scope -> TanStack Query v5 paginated referrals list -> retry-safe approve/reverse/create/delete mutations. */
const EMPTY_REFERRALS: ReferralRow[] = [];
const DEFAULT_LIST_PAGE_LIMIT = 25;
interface RefRequestError { status?: number; code?: string; message?: string }
interface ReferralPageMeta { total: number; page: number; limit: number; totalPages: number }
interface ReferralPageResult { items: ReferralRow[]; meta: ReferralPageMeta }
const makeRefErr = (status?: number, code?: string, message?: string) => Object.assign(new Error(message ?? code ?? 'REQUEST_FAILED'), { status, code });
const parseArrayPayload = (data: unknown): unknown[] =>
  Array.isArray(data) ? data : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items) ? (data as { items: unknown[] }).items : [];
function toBonusMinor(row: ReferralRow): number {
  if (typeof row.bonusMinor === 'number' && Number.isFinite(row.bonusMinor)) return Math.max(100, Math.round(row.bonusMinor));
  const minor = parseReferralRupeesToMinor(String(row.bonus ?? '').replace(/[^0-9.]/g, ''));
  return minor > 0 ? Math.max(100, minor) : 0;
}

/** Manages live referral bonus records and approve/reverse/create/delete mutations via TanStack Query v5. */
export function useManagerMembersReferralBonusData(
  scope: ManagerMembersReferralBonusTenantScope = {},
  options?: { page?: number; limit?: number; search?: string; status?: string; method?: string; dateFrom?: string; dateTo?: string },
) {
  const tErrors = useTranslations('manager.manager_referral_bonus.errors');
  const queryClient = useQueryClient();
  const approveKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const reverseKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.max(1, Math.min(100, options?.limit ?? DEFAULT_LIST_PAGE_LIMIT));
  const listParams = useMemo(() => ({
    page, limit,
    ...(options?.search?.trim() ? { search: options.search.trim() } : {}),
    ...(options?.status && options.status !== 'All' ? { status: options.status } : {}),
    ...(options?.method && options.method !== 'All' ? { method: options.method } : {}),
    ...(options?.dateFrom ? { dateFrom: options.dateFrom } : {}),
    ...(options?.dateTo ? { dateTo: options.dateTo } : {}),
  }), [page, limit, options?.search, options?.status, options?.method, options?.dateFrom, options?.dateTo]);
  const listKey = MANAGER_MEMBERS_REFERRAL_BONUS_QUERY_KEYS.list(tenantScope);
  const referralsQuery = useQuery({
    queryKey: [...listKey, listParams] as const, staleTime: 30_000, placeholderData: keepPreviousData,
    queryFn: async (): Promise<ReferralPageResult> => {
      const res = await fetchManagerReferralBonuses(listParams);
      if (!res.success) {
        logger.warn('Failed to load referral bonus records', { status: res.statusCode, code: res.errorCode });
        toast.error(resolveSafeReferralErrorMessage(res.message, res.statusCode, res.errorCode, tErrors(resolveReferralErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED'))), { id: 'referral-load-error' });
        throw makeRefErr(res.statusCode, res.errorCode, res.message);
      }
      const items = parseArrayPayload(res.data) as ReferralRow[];
      const rawMeta = res.meta as Partial<ReferralPageMeta> | undefined;
      const total = typeof rawMeta?.total === 'number' ? rawMeta.total : items.length;
      const effLimit = typeof rawMeta?.limit === 'number' && rawMeta.limit > 0 ? rawMeta.limit : limit;
      const effPage = typeof rawMeta?.page === 'number' && rawMeta.page > 0 ? rawMeta.page : page;
      const totalPages = typeof rawMeta?.totalPages === 'number' ? rawMeta.totalPages : Math.max(0, Math.ceil(total / effLimit));
      return { items, meta: { total, page: effPage, limit: effLimit, totalPages } };
    },
  });
  const updateRecords = useCallback(
    (updater: SetStateAction<ReferralRow[]>) => queryClient.setQueryData<ReferralPageResult>([...listKey, listParams], (prev) => {
      const cur = prev?.items ?? EMPTY_REFERRALS;
      const next = typeof updater === 'function' ? updater(cur) : updater;
      return { items: next, meta: prev?.meta ?? { total: next.length, page, limit, totalPages: Math.max(0, Math.ceil(next.length / limit)) } };
    }),
    [queryClient, listKey, listParams, page, limit],
  );
  const onMutationError = (err: unknown, context: string, fallback: 'APPROVE_FAILED' | 'CREATE_FAILED' | 'DELETE_FAILED', id: string) => {
    const { status, code, message } = (typeof err === 'object' && err !== null ? err : {}) as RefRequestError;
    logger.warn(context, { status, code });
    toast.error(resolveSafeReferralErrorMessage(message, status, code, tErrors(resolveReferralErrorKey(status, code, fallback))), { id });
  };
  const approveMutation = useMutation({
    mutationFn: async (input: { id: string; redeemAmountMinor?: number; method?: string; notes?: string }) => {
      const res = await approveManagerReferralBonus(input.id, nextReferralIdempotencyKey(approveKeyRef, JSON.stringify(input), createIdempotencyKey), { redeemAmountMinor: input.redeemAmountMinor, method: input.method, notes: input.notes });
      if (!res.success) throw makeRefErr(res.statusCode, res.errorCode, res.message);
      return res.data;
    },
    onSuccess: async () => { approveKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: listKey }); },
    onError: (err) => onMutationError(err, 'Failed to approve referral bonus', 'APPROVE_FAILED', 'referral-approve-error'),
  });
  const reverseMutation = useMutation({
    mutationFn: async (input: { id: string; voucherId: string; reason?: string }) => {
      const res = await reverseManagerReferralVoucher(input.id, input.voucherId, nextReferralIdempotencyKey(reverseKeyRef, JSON.stringify(input), createIdempotencyKey), input.reason);
      if (!res.success) throw makeRefErr(res.statusCode, res.errorCode, res.message);
      return res.data;
    },
    onSuccess: async () => { reverseKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: listKey }); },
    onError: (err) => onMutationError(err, 'Failed to reverse referral voucher', 'APPROVE_FAILED', 'referral-reverse-error'),
  });
  const createMutation = useMutation({
    mutationFn: async (newRow: ReferralRow) => {
      const plannedMethod: 'FEE_ADJUSTMENT' | 'CASH_UPI' | undefined =
        newRow.method === 'UPI Cash' ? 'CASH_UPI' : newRow.method === 'Fee Discount' ? 'FEE_ADJUSTMENT' : undefined;
      const body = {
        referrerMemberId: newRow.referrerMemberId ?? '',
        referredMemberId: newRow.referredMemberId || undefined,
        referredMemberName: newRow.referred,
        bonusMinor: toBonusMinor(newRow),
        ...(plannedMethod ? { plannedMethod } : {}),
      };
      const res = await createManagerReferralBonus(body, nextReferralIdempotencyKey(createKeyRef, JSON.stringify(body), createIdempotencyKey));
      if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
        throw makeRefErr(!res.success ? res.statusCode : undefined, !res.success ? res.errorCode : undefined, !res.success ? res.message : undefined);
      }
      return String(res.data.id);
    },
    onSuccess: async () => { createKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: listKey }); },
    onError: (err) => onMutationError(err, 'Failed to create referral bonus', 'CREATE_FAILED', 'referral-add-error'),
  });
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteManagerReferralBonus(id, nextReferralIdempotencyKey(deleteKeyRef, id, createIdempotencyKey));
      if (!res.success) throw makeRefErr(res.statusCode, res.errorCode, res.message);
      return res.data;
    },
    onSuccess: async () => { deleteKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: listKey }); },
    onError: (err) => onMutationError(err, 'Failed to delete referral bonus', 'DELETE_FAILED', 'referral-delete-error'),
  });
  const approveReferral = useCallback(async (id: string, payload?: { redeemAmountMinor?: number; method?: string; notes?: string }) => approveMutation.mutateAsync({ id, ...payload }).then(() => true).catch(() => false), [approveMutation]);
  const reverseVoucher = useCallback(async (id: string, voucherId: string, reason?: string) => reverseMutation.mutateAsync({ id, voucherId, reason }).then(() => true).catch(() => false), [reverseMutation]);
  const createReferral = useCallback(async (newRow: ReferralRow): Promise<{ ok: boolean; createdId?: string }> => createMutation.mutateAsync(newRow).then((createdId) => ({ ok: true, createdId })).catch(() => ({ ok: false })), [createMutation]);
  const deleteReferral = useCallback(async (id: string) => deleteMutation.mutateAsync(id).then(() => true).catch(() => false), [deleteMutation]);
  const records = referralsQuery.data?.items ?? EMPTY_REFERRALS;
  const meta: ReferralPageMeta = referralsQuery.data?.meta ?? { total: records.length, page, limit, totalPages: Math.max(0, Math.ceil(records.length / limit)) };
  return {
    records, meta, updateRecords, setRecords: updateRecords,
    approveReferral, reverseVoucher, createReferral, deleteReferral,
    isLoading: referralsQuery.isPending, isError: referralsQuery.isError, error: referralsQuery.error, refetch: referralsQuery.refetch,
    isMutating: approveMutation.isPending || reverseMutation.isPending || createMutation.isPending || deleteMutation.isPending,
  };
}
