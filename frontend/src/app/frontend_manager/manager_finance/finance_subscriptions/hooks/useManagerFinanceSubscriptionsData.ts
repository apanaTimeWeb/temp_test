'use client';
// DATA FLOW: Tenant scope (library/branch/user) -> TanStack Query v5 subscriptions list -> finance_subscriptions.api -> backend.

import { cancelManagerSubscription, exportManagerSubscriptionsReport, fetchManagerSubscriptions, renewManagerSubscription, upgradeManagerSubscription } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.query_keys';
import type { ManagerFinanceSubscriptionsTenantScope, SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { resolveSubscriptionsErrorKey, type SubscriptionsErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_subscriptions/utils/ManagerFinanceSubscriptionsFormatting';
import { downloadServerSubscriptionsCsv } from '@/app/frontend_manager/manager_finance/finance_subscriptions/utils/ManagerFinanceSubscriptionsHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from '@/lib/toast';

export type { SubscriptionListRecord };

type SubErrorCode = 'LOAD_FAILED' | 'RENEW_FAILED' | 'UPGRADE_FAILED' | 'CANCEL_FAILED';
const EMPTY_ROWS: SubscriptionListRecord[] = [];
const LIST_PAGE_LIMIT = 100;
const LIST_MAX_PAGES = 10;

class SubscriptionRequestError extends Error {
  constructor(public readonly code: SubscriptionsErrorMessageKey, public readonly safeMessage?: string) {
    super(safeMessage || code);
    this.name = 'SubscriptionRequestError';
  }
}

/** Manages live paginated subscriptions fetching, server CSV export, and lifecycle mutations via TanStack Query v5. */
export function useManagerFinanceSubscriptionsData(scope: ManagerFinanceSubscriptionsTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_subscriptions.errors');
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser('manager');
  const renewKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const upgradeKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const cancelKeyRef = useRef<{ id: string; key: string } | null>(null);

  const tenantScope = useMemo(
    () => ({
      tenantId: scope.tenantId ?? currentUser?.libraryId ?? currentUser?.tenantId ?? null,
      branchId: scope.branchId ?? currentUser?.branchId ?? null,
      userId: scope.userId ?? currentUser?.userId ?? null,
    }),
    [scope.tenantId, scope.branchId, scope.userId, currentUser?.libraryId, currentUser?.tenantId, currentUser?.branchId, currentUser?.userId],
  );
  const listKey = MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.list(tenantScope);
  const invalidateAll = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.all(tenantScope) }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'renewals'] }),
      queryClient.invalidateQueries({ queryKey: ['manager_dashboard_overview'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'collect_fee'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'seats_shifts_lockers', 'seats_matrix'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'seats_shifts_lockers', 'seats_history'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'seats_shifts_lockers', 'lockers_management'] }),
    ]);
  const safeText = useCallback((res: { message?: string; statusCode?: number; errorCode?: string }, fallback: string) => {
    const code = res.statusCode ?? 0;
    if (code >= StatusCodes.BAD_REQUEST && code < StatusCodes.INTERNAL_SERVER_ERROR && code !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA') {
      return resolveSafeApiErrorMessage(res.message, code, fallback);
    }
    return fallback;
  }, []);
  const fail = (tag: string, code: SubErrorCode, res: { statusCode: number; errorCode: string; message?: string; requestId: string }): SubscriptionRequestError => {
    logger.warn(tag, { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
    const key = resolveSubscriptionsErrorKey(res.statusCode, res.errorCode, code);
    return new SubscriptionRequestError(key, safeText(res, tErrors(key)));
  };

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<SubscriptionListRecord[]> => {
      const collected: SubscriptionListRecord[] = [];
      for (let page = 1; page <= LIST_MAX_PAGES; page += 1) {
        const res = await fetchManagerSubscriptions({ page, limit: LIST_PAGE_LIMIT });
        if (!res.success) {
          const err = fail('manager_subscriptions.list_failed', 'LOAD_FAILED', res);
          toast.error(err.safeMessage ?? tErrors(err.code), { id: 'subscriptions-load-error' });
          throw err;
        }
        collected.push(...res.data);
        const totalPages = res.meta?.totalPages;
        if (res.data.length < LIST_PAGE_LIMIT || (typeof totalPages === 'number' && page >= totalPages)) break;
      }
      return collected;
    },
  });

  const renewMutation = useMutation({
    mutationFn: async (v: { id: string; months: number; amountPaidMinor: number; discountMinor?: number; paymentMode: string; referenceNo?: string }) => {
      const fp = `${v.id}|${v.months}|${v.amountPaidMinor}|${v.discountMinor ?? ''}|${v.paymentMode}|${v.referenceNo ?? ''}`;
      if (renewKeyRef.current?.fp !== fp) renewKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await renewManagerSubscription(v.id, { months: v.months, amountPaidMinor: v.amountPaidMinor, discountMinor: v.discountMinor, paymentMode: v.paymentMode, referenceNo: v.referenceNo }, renewKeyRef.current.key);
      if (!res.success) throw fail('manager_subscriptions.renew_failed', 'RENEW_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { renewKeyRef.current = null; await invalidateAll(); },
    onError: (err) => { toast.error(err instanceof SubscriptionRequestError ? (err.safeMessage ?? tErrors(err.code)) : tErrors('RENEW_FAILED'), { id: 'subscriptions-renew-error' }); },
  });

  const upgradeMutation = useMutation({
    mutationFn: async (v: { id: string; targetPlanId?: string; targetShiftId?: string; newPlanName: string; newShiftName: string; netPayableMinor: number; paymentMode?: string }) => {
      const fp = `${v.id}|${v.targetPlanId ?? ''}|${v.targetShiftId ?? ''}|${v.newPlanName}|${v.newShiftName}|${v.netPayableMinor}|${v.paymentMode ?? ''}`;
      if (upgradeKeyRef.current?.fp !== fp) upgradeKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await upgradeManagerSubscription(v.id, { targetPlanId: v.targetPlanId, targetShiftId: v.targetShiftId, newPlanName: v.newPlanName, newShiftName: v.newShiftName, netPayableMinor: v.netPayableMinor, paymentMode: v.paymentMode }, upgradeKeyRef.current.key);
      if (!res.success) throw fail('manager_subscriptions.upgrade_failed', 'UPGRADE_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { upgradeKeyRef.current = null; await invalidateAll(); },
    onError: (err) => { toast.error(err instanceof SubscriptionRequestError ? (err.safeMessage ?? tErrors(err.code)) : tErrors('UPGRADE_FAILED'), { id: 'subscriptions-upgrade-error' }); },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      if (cancelKeyRef.current?.id !== id) cancelKeyRef.current = { id, key: createIdempotencyKey() };
      const res = await cancelManagerSubscription(id, cancelKeyRef.current.key);
      if (!res.success) throw fail('manager_subscriptions.cancel_failed', 'CANCEL_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { cancelKeyRef.current = null; await invalidateAll(); },
    onError: (err) => { toast.error(err instanceof SubscriptionRequestError ? (err.safeMessage ?? tErrors(err.code)) : tErrors('CANCEL_FAILED'), { id: 'subscriptions-cancel-error' }); },
  });

  const setRows = useCallback((updater: SetStateAction<SubscriptionListRecord[]>) => {
    queryClient.setQueryData<SubscriptionListRecord[]>(listKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
  }, [listKey, queryClient]);

  const exportSubscriptionsCsvReport = useCallback(async (params?: { status?: string; search?: string; plan?: string; shift?: string }): Promise<{ ok: boolean; count?: number; error?: string }> => {
    const res = await exportManagerSubscriptionsReport(params);
    if (!res.success) {
      const msg = safeText(res, tErrors(resolveSubscriptionsErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED')));
      toast.error(msg, { id: 'subscriptions-export-error' });
      return { ok: false, error: msg };
    }
    downloadServerSubscriptionsCsv(res.data.filename, res.data.csv);
    return { ok: true, count: res.data.count };
  }, [safeText, tErrors]);

  return {
    rows: query.data ?? EMPTY_ROWS, setRows, exportSubscriptionsCsvReport,
    renewSubscription: renewMutation.mutateAsync, upgradeSubscription: upgradeMutation.mutateAsync, cancelSubscription: cancelMutation.mutateAsync,
    isLoading: query.isPending, isRenewing: renewMutation.isPending, isUpgrading: upgradeMutation.isPending, isCancelling: cancelMutation.isPending,
    isError: query.isError, error: query.error ? (query.error instanceof SubscriptionRequestError ? (query.error.safeMessage ?? tErrors(query.error.code)) : tErrors('LOAD_FAILED')) : null,
    refetch: query.refetch,
  };
}
