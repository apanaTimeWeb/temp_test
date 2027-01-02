'use client';
// DATA FLOW: Session QueryTenantScope + settlementDate -> TanStack Query v5 queries -> mutations hook.

import {
  fetchManagerDailySettlementKpis,
  fetchManagerDailySettlementShifts,
  fetchManagerDailySettlements,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.query_keys';
import { SETTLEMENT_MAX_QUERY_LIMIT } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import {
  useManagerAccountsDailySettlementMutations,
  type SettleShiftOptions,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementMutations';
import type { ManagerDailySettlementKpis } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema';
import type {
  Entry,
  ManagerDailySettlementQueryScope,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { resolveSettlementErrorMessage } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementHelpers';
import { getCurrentUser } from '@/lib/auth';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

export type { SettleShiftOptions };

/**
 * @description Owns tenant-scoped TanStack Query v5 list & KPI reads and composes settlement mutations.
 * @dependencies Requires QueryClientProvider, NextIntlClientProvider, and active manager auth session.
 * @edge-case Includes tenantId/branchId/userId in every query key to prevent cross-tenant cache leaks.
 */
export function useManagerAccountsDailySettlementData(settlementDate: string, libraryId?: string) {
  const tErrors = useTranslations('manager.manager_daily_settlement.errors');
  const queryClient = useQueryClient();
  const sessionUser = getCurrentUser('manager');

  const scope = useMemo<ManagerDailySettlementQueryScope>(
    () => ({
      tenantId: libraryId ?? sessionUser?.libraryId ?? sessionUser?.tenantId ?? 'active',
      branchId: sessionUser?.branchId ?? null,
      userId: sessionUser?.userId ?? sessionUser?.id ?? 'anon',
    }),
    [libraryId, sessionUser?.libraryId, sessionUser?.tenantId, sessionUser?.branchId, sessionUser?.userId, sessionUser?.id],
  );

  const query = useQuery({
    queryKey: MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedList(scope, settlementDate, 'all', 1, SETTLEMENT_MAX_QUERY_LIMIT),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Entry[]> => {
      const combined: Entry[] = [];
      for (let page = 1; page <= 20; page += 1) {
        const res = await fetchManagerDailySettlements({
          date: settlementDate || undefined,
          branchId: scope.branchId ?? undefined,
          page,
          limit: SETTLEMENT_MAX_QUERY_LIMIT,
        });
        if (!res.success) {
          throw new Error(resolveSettlementErrorMessage(res.errorCode, res.statusCode, res.message, tErrors, 'LOAD_FAILED'));
        }
        combined.push(...res.data);
        if (!res.meta?.hasNextPage || res.data.length === 0) break;
      }
      return combined;
    },
  });

  const kpisQuery = useQuery({
    queryKey: MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedKpis(scope, settlementDate || 'all'),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<ManagerDailySettlementKpis> => {
      const res = await fetchManagerDailySettlementKpis({
        date: settlementDate || undefined,
        allDates: !settlementDate,
        branchId: scope.branchId ?? undefined,
      });
      if (!res.success) {
        throw new Error(resolveSettlementErrorMessage(res.errorCode, res.statusCode, res.message, tErrors, 'LOAD_FAILED'));
      }
      return res.data;
    },
  });

  const shiftsQuery = useQuery({
    queryKey: [...MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedAll(scope), 'shifts'] as const,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerDailySettlementShifts(scope.branchId ?? undefined);
      if (!res.success) {
        throw new Error(resolveSettlementErrorMessage(res.errorCode, res.statusCode, res.message, tErrors, 'LOAD_FAILED'));
      }
      return res.data;
    },
  });

  const entries = useMemo(() => query.data ?? [], [query.data]);
  const availableShifts = useMemo(() => {
    const names = (shiftsQuery.data ?? []).map((s) => s.name.trim()).filter(Boolean);
    if (names.length > 0) return names;
    return [...new Set(entries.map((e) => e.shift.trim()).filter(Boolean))];
  }, [shiftsQuery.data, entries]);
  const mutations = useManagerAccountsDailySettlementMutations(scope, settlementDate, entries, kpisQuery.data ?? null);

  const syncBalances = useCallback(async (): Promise<void> => {
    const [listRes, kpiRes] = await Promise.all([query.refetch(), kpisQuery.refetch()]);
    if (listRes.isError) throw listRes.error;
    if (kpiRes.isError) throw kpiRes.error;
  }, [query, kpisQuery]);

  const markEntrySettled = useCallback(
    (shiftName: string) => {
      void queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedAll(scope) });
      void shiftName;
    },
    [queryClient, scope],
  );

  return {
    entries,
    kpis: kpisQuery.data ?? null,
    availableShifts,
    branchLabel: sessionUser?.branchName || sessionUser?.libraryName || undefined,
    sessionManagerName: sessionUser?.displayName || sessionUser?.name || '',
    ...mutations,
    syncBalances,
    markEntrySettled,
    refetchAll: syncBalances,
    isLoading: query.isPending,
    isKpisLoading: kpisQuery.isPending,
    isFetching: query.isFetching || kpisQuery.isFetching,
    isError: query.isError,
    isKpisError: kpisQuery.isError,
    error: query.isError
      ? query.error instanceof Error && query.error.message.trim().length > 0
        ? query.error.message
        : tErrors('LOAD_FAILED')
      : null,
    kpisError: kpisQuery.isError
      ? kpisQuery.error instanceof Error && kpisQuery.error.message.trim().length > 0
        ? kpisQuery.error.message
        : tErrors('KPI_LOAD_FAILED')
      : null,
  };
}
