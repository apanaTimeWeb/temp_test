// RESPONSIBILITY: Sync active subscribers search, filters, and pagination state with URL query parameters and 300ms debounce.
// FLOW: URLSearchParams -> useSuperadminSubscriptionsActiveSubscribersUrlState -> queryFilters + router.replace.
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ACTIVE_SUBSCRIBERS_SEARCH_DEBOUNCE_MS,
  useSuperadminSubscriptionsActiveSubscribersDebounce,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/hooks/useSuperadminSubscriptionsActiveSubscribersDebounce';

const VALID_PAGE_SIZES = new Set([10, 20, 50, 100]);
const DEFAULT_PAGE_SIZE = 20;

function parsePositiveInt(raw: string | null, fallback: number, max?: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return max ? Math.min(parsed, max) : parsed;
}

function parseStatusParam(raw: string | null): string {
  if (raw === 'Paid' || raw === 'Due Soon' || raw === 'Overdue') return raw;
  return 'all';
}

function parseCycleParam(raw: string | null): string {
  if (raw === 'Monthly' || raw === 'Yearly') return raw;
  return 'all';
}

export function useSuperadminSubscriptionsActiveSubscribersUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQueryState] = useState<string>(() => searchParams.get('search') ?? '');
  const [planFilter, setPlanFilterState] = useState<string>(() => searchParams.get('plan') ?? 'all');
  const [statusFilter, setStatusFilterState] = useState<string>(() => parseStatusParam(searchParams.get('status')));
  const [cycleFilter, setCycleFilterState] = useState<string>(() => parseCycleParam(searchParams.get('cycle')));
  const [page, setPageState] = useState<number>(() => parsePositiveInt(searchParams.get('page'), 1));
  const [limit, setLimitState] = useState<number>(() => {
    const parsed = parsePositiveInt(searchParams.get('limit'), DEFAULT_PAGE_SIZE, 100);
    return VALID_PAGE_SIZES.has(parsed) ? parsed : DEFAULT_PAGE_SIZE;
  });

  const debouncedSearch = useSuperadminSubscriptionsActiveSubscribersDebounce(
    searchQuery.trim(),
    ACTIVE_SUBSCRIBERS_SEARCH_DEBOUNCE_MS,
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (planFilter !== 'all') params.set('plan', planFilter);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (cycleFilter !== 'all') params.set('cycle', cycleFilter);
    if (page > 1) params.set('page', String(page));
    if (limit !== DEFAULT_PAGE_SIZE) params.set('limit', String(limit));

    const nextQuery = params.toString();
    const currentQuery = searchParams.toString();
    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
    }
  }, [debouncedSearch, planFilter, statusFilter, cycleFilter, page, limit, pathname, router, searchParams]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    setPageState(1);
  }, []);

  const setPlanFilter = useCallback((value: string) => {
    setPlanFilterState(value);
    setPageState(1);
  }, []);

  const setStatusFilter = useCallback((value: string) => {
    setStatusFilterState(value);
    setPageState(1);
  }, []);

  const setCycleFilter = useCallback((value: string) => {
    setCycleFilterState(value);
    setPageState(1);
  }, []);

  const setLimit = useCallback((nextLimit: number) => {
    const safeLimit = VALID_PAGE_SIZES.has(nextLimit) ? nextLimit : DEFAULT_PAGE_SIZE;
    setLimitState(safeLimit);
    setPageState(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState('');
    setPlanFilterState('all');
    setStatusFilterState('all');
    setCycleFilterState('all');
    setPageState(1);
  }, []);

  const normalizedStatus: 'ALL' | 'Paid' | 'Due Soon' | 'Overdue' =
    statusFilter === 'Paid' || statusFilter === 'Due Soon' || statusFilter === 'Overdue'
      ? statusFilter
      : 'ALL';

  const normalizedCycle: 'ALL' | 'Monthly' | 'Yearly' =
    cycleFilter === 'Monthly' || cycleFilter === 'Yearly' ? cycleFilter : 'ALL';

  const queryFilters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      plan: planFilter,
      status: normalizedStatus,
      cycle: normalizedCycle,
      page,
      limit,
    }),
    [debouncedSearch, planFilter, normalizedStatus, normalizedCycle, page, limit],
  );

  const hasActiveFilters =
    searchQuery !== '' || planFilter !== 'all' || statusFilter !== 'all' || cycleFilter !== 'all';

  return {
    searchQuery,
    setSearchQuery,
    planFilter,
    setPlanFilter,
    statusFilter,
    setStatusFilter,
    cycleFilter,
    setCycleFilter,
    page,
    setPage: setPageState,
    limit,
    setLimit,
    queryFilters,
    hasActiveFilters,
    resetFilters,
  };
}
