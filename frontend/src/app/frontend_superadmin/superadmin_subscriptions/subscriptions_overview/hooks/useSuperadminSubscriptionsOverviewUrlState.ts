// RESPONSIBILITY: Sync subscriptions_overview search, status filter, page, and limit with URL search params.
// DATA FLOW: URLSearchParams <-> useSuperadminSubscriptionsOverviewUrlState -> useSuperadminSubscriptionsOverview.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSuperadminSubscriptionsOverviewDebounce } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewDebounce';

const VALID_PAGE_SIZES = new Set([10, 20, 50, 100]);

export function useSuperadminSubscriptionsOverviewUrlState() {
  const [searchQuery, setSearchQueryState] = useState('');
  const [statusFilter, setStatusFilterState] = useState<string>('all');
  const [planFilter, setPlanFilterState] = useState<string>('all');
  const [cycleFilter, setCycleFilterState] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(10);
  const [urlReady, setUrlReady] = useState(false);

  const debouncedSearch = useSuperadminSubscriptionsOverviewDebounce(searchQuery.trim(), 300);

  // Effect contract: hydrate initial filter/pagination state once from URL query params on mount.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get('search') ?? '';
    const st = params.get('status') ?? 'all';
    const pl = params.get('plan') ?? 'all';
    const cy = params.get('cycle') ?? 'all';
    const pg = Number(params.get('page'));
    const lm = Number(params.get('limit'));
    if (q) setSearchQueryState(q);
    if (st) setStatusFilterState(st);
    if (pl) setPlanFilterState(pl);
    if (cy) setCycleFilterState(cy);
    if (Number.isInteger(pg) && pg >= 1) setPage(pg);
    if (VALID_PAGE_SIZES.has(lm)) setLimitState(lm);
    setUrlReady(true);
  }, []);

  // Effect contract: mirror shareable filter/pagination params into the URL without adding history entries.
  useEffect(() => {
    if (!urlReady || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (debouncedSearch) params.set('search', debouncedSearch);
    else params.delete('search');
    if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
    else params.delete('status');
    if (planFilter && planFilter !== 'all') params.set('plan', planFilter);
    else params.delete('plan');
    if (cycleFilter && cycleFilter !== 'all') params.set('cycle', cycleFilter);
    else params.delete('cycle');
    if (page > 1) params.set('page', String(page));
    else params.delete('page');
    if (limit !== 10) params.set('limit', String(limit));
    else params.delete('limit');
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) window.history.replaceState(window.history.state, '', nextUrl);
  }, [debouncedSearch, statusFilter, planFilter, cycleFilter, page, limit, urlReady]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((value: string) => {
    setStatusFilterState(value);
    setPage(1);
  }, []);

  const setPlanFilter = useCallback((value: string) => {
    setPlanFilterState(value);
    setPage(1);
  }, []);

  const setCycleFilter = useCallback((value: string) => {
    setCycleFilterState(value);
    setPage(1);
  }, []);

  const setLimit = useCallback((next: number) => {
    setLimitState(next);
    setPage(1);
  }, []);

  return {
    searchQuery,
    debouncedSearch,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    planFilter,
    setPlanFilter,
    cycleFilter,
    setCycleFilter,
    page,
    setPage,
    limit,
    setLimit,
  };
}
