// DATA FLOW: TanStack Query (fetchDailySettlements) + UI filter/modal state -> AdminAccountsDailySettlementPage
'use client';

import {
  fetchDailySettlementKpis,
  fetchDailySettlements,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import {
  adminAccountsDailySettlementKeys,
  buildDailySettlementScopeKey,
  type AdminAccountsDailySettlementQueryScope,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.query_keys';
import type {
  DailySettlementFilterParams,
  DailySettlementKpiFilterParams,
  DailySettlementRecord,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  useAdminAccountsDailySettlementUrlSync,
  type TabFilter,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementUrlSync';
import { resolveAdminAccountsDailySettlementErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/resolveAdminAccountsDailySettlementErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';

export type { TabFilter };

function buildSessionScope(branchFilter: string): AdminAccountsDailySettlementQueryScope {
  const user = getCurrentUser('admin');
  return {
    tenantId: typeof user?.libraryId === 'string' ? user.libraryId : undefined,
    userId: typeof user?.userId === 'string' ? user.userId : undefined,
    ...(typeof user?.role === 'string' && user.role ? { role: user.role } : {}),
    branchId: branchFilter !== 'ALL' ? branchFilter : undefined,
  };
}

/** Manages live daily settlement queries, debounced search, URL sync (?tab=&?q=), and modal state. */
export function useAdminAccountsDailySettlementState(
  initialRecords?: DailySettlementRecord[],
  dateFilters?: { startDate?: string; endDate?: string },
) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const {
    tabFilter,
    setTabFilter,
    branchFilter,
    setBranchFilter,
    searchQuery,
    setSearchQuery,
    debouncedSearch,
    detailId,
    openDetail,
    closeDetail,
  } = useAdminAccountsDailySettlementUrlSync();
  const [approvingRecord, setApprovingRecord] = useState<DailySettlementRecord | null>(null);
  const [flaggingRecord, setFlaggingRecord] = useState<DailySettlementRecord | null>(null);

  const queryFilters: DailySettlementFilterParams = useMemo(() => ({
    ...(branchFilter !== 'ALL' ? { branchId: branchFilter } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(dateFilters?.startDate ? { startDate: dateFilters.startDate } : {}),
    ...(dateFilters?.endDate ? { endDate: dateFilters.endDate } : {}),
    limit: 100,
  }), [branchFilter, debouncedSearch, dateFilters?.startDate, dateFilters?.endDate]);

  const queryScope = buildSessionScope(branchFilter);
  const scopeKey = buildDailySettlementScopeKey(queryScope);
  const prevListScopeRef = useRef(scopeKey);
  const prevKpiScopeRef = useRef(scopeKey);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminAccountsDailySettlementKeys.list(queryScope, queryFilters),
    queryFn: () => fetchDailySettlements(queryFilters),
    enabled: initialRecords === undefined,
    initialData: initialRecords,
    placeholderData: (previousData) => {
      if (prevListScopeRef.current !== scopeKey) { prevListScopeRef.current = scopeKey; return undefined; }
      return previousData;
    },
  });

  const records = useMemo(() => data ?? initialRecords ?? [], [data, initialRecords]);
  const availableBranches = useMemo(() => {
    const branchMap = new Map<string, string>();
    records.forEach((r) => { if (r.branchId && r.branchName) branchMap.set(r.branchId, r.branchName); });
    return Array.from(branchMap.entries()).map(([id, name]) => ({ id, name }));
  }, [records]);

  const baseFilteredRecords = useMemo(() => records.filter((r) => {
    if (branchFilter !== 'ALL' && r.branchId.toLowerCase() !== branchFilter.toLowerCase() && !r.branchName.toLowerCase().includes(branchFilter.toLowerCase())) return false;
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      if (!r.managerName.toLowerCase().includes(q) && !r.branchName.toLowerCase().includes(q) && !r.shiftName.toLowerCase().includes(q) && !(r.bankReferenceNumber?.toLowerCase().includes(q) ?? false)) return false;
    }
    return true;
  }), [records, branchFilter, debouncedSearch]);

  const filteredRecords = useMemo(() => (tabFilter === 'ALL' ? baseFilteredRecords : baseFilteredRecords.filter((r) => r.status === tabFilter)), [baseFilteredRecords, tabFilter]);
  const tabCounts = useMemo(() => ({
    all: baseFilteredRecords.length,
    pending: baseFilteredRecords.filter((r) => r.status === 'PENDING_APPROVAL').length,
    approved: baseFilteredRecords.filter((r) => r.status === 'APPROVED').length,
    flagged: baseFilteredRecords.filter((r) => r.status === 'DISCREPANCY_FLAGGED').length,
  }), [baseFilteredRecords]);

  const errorMessage = isError ? resolveAdminAccountsDailySettlementErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('LOAD_ERROR') }) : null;
  const kpiFilters: DailySettlementKpiFilterParams = useMemo(() => ({
    ...(branchFilter !== 'ALL' ? { branchId: branchFilter } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(dateFilters?.startDate ? { startDate: dateFilters.startDate } : {}),
    ...(dateFilters?.endDate ? { endDate: dateFilters.endDate } : {}),
  }), [branchFilter, debouncedSearch, dateFilters?.startDate, dateFilters?.endDate]);
  const {
    data: kpis,
    isError: isKpisError,
    error: kpisError,
    refetch: refetchKpis,
  } = useQuery({
    queryKey: adminAccountsDailySettlementKeys.kpis(queryScope, kpiFilters),
    queryFn: () => fetchDailySettlementKpis(kpiFilters),
    enabled: initialRecords === undefined,
    placeholderData: (previousData) => {
      if (prevKpiScopeRef.current !== scopeKey) { prevKpiScopeRef.current = scopeKey; return undefined; }
      return previousData;
    },
  });

  const kpisErrorMessage = isKpisError
    ? resolveAdminAccountsDailySettlementErrorMessage(kpisError, {
      network: t('ERROR_NETWORK'),
      timeout: t('ERROR_TIMEOUT'),
      generic: typeof t.has === 'function' && t.has('KPI_LOAD_ERROR') ? t('KPI_LOAD_ERROR') : t('LOAD_ERROR'),
    })
    : null;

  return {
    records, baseFilteredRecords, tabCounts, kpis: initialRecords === undefined ? kpis ?? null : null,
    isKpisError: initialRecords === undefined ? isKpisError : false,
    kpisErrorMessage: initialRecords === undefined ? kpisErrorMessage : null,
    refetchKpis,
    serverBusinessDate: kpis?.businessDate ?? null, serverTimezone: kpis?.timezone ?? null,
    isLoading: initialRecords === undefined ? isLoading : false,
    isError, errorMessage, refetch, filteredRecords, tabFilter, setTabFilter, branchFilter, setBranchFilter,
    searchQuery, setSearchQuery, availableBranches, approvingRecord, setApprovingRecord, flaggingRecord, setFlaggingRecord,
    detailId, openDetail, closeDetail,
  };
}
