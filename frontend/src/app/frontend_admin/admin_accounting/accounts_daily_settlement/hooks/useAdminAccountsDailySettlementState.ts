// DATA FLOW: TanStack Query (fetchDailySettlements) + UI filter/modal state -> AdminAccountsDailySettlementPage
'use client';

import {
  fetchDailySettlementKpis,
  fetchDailySettlements,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import { adminAccountsDailySettlementKeys } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.query_keys';
import type {
  DailySettlementFilterParams,
  DailySettlementRecord,
  SettlementStatus,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

export type TabFilter = 'ALL' | SettlementStatus;

/** Manages live daily settlement queries, debounced search, URL sync, and modal selection state. */
export function useAdminAccountsDailySettlementState(
  initialRecords?: DailySettlementRecord[],
  dateFilters?: { startDate?: string; endDate?: string },
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialStatus = searchParams.get('status');
  const validInitialTab: TabFilter =
    initialStatus === 'PENDING_APPROVAL' || initialStatus === 'APPROVED' || initialStatus === 'DISCREPANCY_FLAGGED'
      ? initialStatus
      : 'ALL';

  const [tabFilter, setTabFilterState] = useState<TabFilter>(validInitialTab);
  const [branchFilter, setBranchFilter] = useState<string>(searchParams.get('branchId') ?? 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(searchParams.get('q') ?? '');
  const [approvingRecord, setApprovingRecord] = useState<DailySettlementRecord | null>(null);
  const [flaggingRecord, setFlaggingRecord] = useState<DailySettlementRecord | null>(null);

  // Debounce search input >= 300ms per Gate 6 performance budget
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const setTabFilter = useCallback(
    (next: TabFilter) => {
      setTabFilterState(next);
      const params = new URLSearchParams(searchParams.toString());
      if (next === 'ALL') params.delete('status');
      else params.set('status', next);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const queryFilters: DailySettlementFilterParams = useMemo(
    () => ({
      ...(branchFilter !== 'ALL' ? { branchId: branchFilter } : {}),
      ...(tabFilter !== 'ALL' ? { status: tabFilter } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(dateFilters?.startDate ? { startDate: dateFilters.startDate } : {}),
      ...(dateFilters?.endDate ? { endDate: dateFilters.endDate } : {}),
      limit: 100,
    }),
    [branchFilter, tabFilter, debouncedSearch, dateFilters?.startDate, dateFilters?.endDate],
  );

  const queryScope = useMemo(
    () => ({ branchId: branchFilter !== 'ALL' ? branchFilter : undefined }),
    [branchFilter],
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminAccountsDailySettlementKeys.list(queryScope, queryFilters),
    queryFn: () => fetchDailySettlements(queryFilters),
    enabled: initialRecords === undefined,
    initialData: initialRecords,
    placeholderData: keepPreviousData,
  });

  const records = useMemo(() => data ?? initialRecords ?? [], [data, initialRecords]);

  const availableBranches = useMemo(() => {
    const branchMap = new Map<string, string>();
    records.forEach((r) => {
      if (r.branchId && r.branchName) branchMap.set(r.branchId, r.branchName);
    });
    return Array.from(branchMap.entries()).map(([id, name]) => ({ id, name }));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (tabFilter !== 'ALL' && r.status !== tabFilter) return false;
      if (
        branchFilter !== 'ALL' &&
        r.branchId.toLowerCase() !== branchFilter.toLowerCase() &&
        !r.branchName.toLowerCase().includes(branchFilter.toLowerCase())
      ) {
        return false;
      }
      if (debouncedSearch) {
        const query = debouncedSearch.toLowerCase();
        const matchesManager = r.managerName.toLowerCase().includes(query);
        const matchesBranch = r.branchName.toLowerCase().includes(query);
        const matchesRef = r.bankReferenceNumber?.toLowerCase().includes(query) ?? false;
        if (!matchesManager && !matchesBranch && !matchesRef) return false;
      }
      return true;
    });
  }, [records, tabFilter, branchFilter, debouncedSearch]);

  const errorMessage = error instanceof ApiResponseError ? error.message : null;

  const { data: kpis } = useQuery({
    queryKey: adminAccountsDailySettlementKeys.kpis(queryScope),
    queryFn: () => fetchDailySettlementKpis(),
    enabled: initialRecords === undefined,
    placeholderData: keepPreviousData,
  });

  return {
    records,
    kpis: initialRecords === undefined ? kpis ?? null : null,
    isLoading: initialRecords === undefined ? isLoading : false,
    isError,
    errorMessage,
    refetch,
    filteredRecords,
    tabFilter,
    setTabFilter,
    branchFilter,
    setBranchFilter,
    searchQuery,
    setSearchQuery,
    availableBranches,
    approvingRecord,
    setApprovingRecord,
    flaggingRecord,
    setFlaggingRecord,
  };
}
