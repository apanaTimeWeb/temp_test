// RESPONSIBILITY: Sync promotions search, active status filter, and pagination with URL query parameters (300ms debounce).
// FLOW: URLSearchParams -> useSuperadminPlansPromotionsUrlState -> queryFilters + router.replace.
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  PLANS_PROMOTIONS_SEARCH_DEBOUNCE_MS,
  useSuperadminPlansPromotionsDebounce,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsDebounce';

export type PromotionsStatusFilter = 'ALL' | 'Active' | 'Expired';
const DEFAULT_PAGE_LIMIT = 12;

function parseStatusParam(raw: string | null): PromotionsStatusFilter {
  if (raw === 'true') return 'Active';
  if (raw === 'false') return 'Expired';
  return 'ALL';
}

function parsePageParam(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export function useSuperadminPlansPromotionsUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQueryState] = useState<string>(() => searchParams.get('search') ?? '');
  const [statusFilter, setStatusFilterState] = useState<PromotionsStatusFilter>(() => parseStatusParam(searchParams.get('active')));
  const [page, setPage] = useState<number>(() => parsePageParam(searchParams.get('page')));
  const debouncedSearch = useSuperadminPlansPromotionsDebounce(
    searchQuery.trim(),
    PLANS_PROMOTIONS_SEARCH_DEBOUNCE_MS,
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (statusFilter === 'Active') params.set('active', 'true');
    if (statusFilter === 'Expired') params.set('active', 'false');
    if (page > 1) params.set('page', String(page));

    const nextQuery = params.toString();
    const currentQuery = searchParams.toString();
    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
    }
  }, [debouncedSearch, statusFilter, page, pathname, router, searchParams]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((value: PromotionsStatusFilter) => {
    setStatusFilterState(value);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState('');
    setStatusFilterState('ALL');
    setPage(1);
  }, []);

  const queryFilters = useMemo(
    () => ({
      page,
      limit: DEFAULT_PAGE_LIMIT,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(statusFilter === 'Active' ? { active: true } : statusFilter === 'Expired' ? { active: false } : {}),
    }),
    [page, debouncedSearch, statusFilter],
  );

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    limit: DEFAULT_PAGE_LIMIT,
    queryFilters,
    hasActiveFilters: searchQuery !== '' || statusFilter !== 'ALL',
    resetFilters,
  };
}
