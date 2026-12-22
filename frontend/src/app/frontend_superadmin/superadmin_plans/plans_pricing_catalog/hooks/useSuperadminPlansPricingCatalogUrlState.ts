// RESPONSIBILITY: Sync plans pricing catalog search, tierType filter, and pagination with URL query parameters (300ms debounce).
// FLOW: URLSearchParams -> useSuperadminPlansPricingCatalogUrlState -> queryFilters + router.replace.
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  PLANS_PRICING_CATALOG_SEARCH_DEBOUNCE_MS,
  useSuperadminPlansPricingCatalogDebounce,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogDebounce';

export type PlansCatalogTierFilter = 'ALL' | 'Starter' | 'Professional' | 'Enterprise' | 'Custom';
const DEFAULT_PAGE_LIMIT = 12;

function parseTierParam(raw: string | null): PlansCatalogTierFilter {
  if (raw === 'Starter' || raw === 'Professional' || raw === 'Enterprise' || raw === 'Custom') return raw;
  return 'ALL';
}

function parsePageParam(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export function useSuperadminPlansPricingCatalogUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQueryState] = useState<string>(() => searchParams.get('search') ?? '');
  const [tierFilter, setTierFilterState] = useState<PlansCatalogTierFilter>(() => parseTierParam(searchParams.get('tierType')));
  const [page, setPage] = useState<number>(() => parsePageParam(searchParams.get('page')));
  const debouncedSearch = useSuperadminPlansPricingCatalogDebounce(
    searchQuery.trim(),
    PLANS_PRICING_CATALOG_SEARCH_DEBOUNCE_MS,
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (tierFilter !== 'ALL') params.set('tierType', tierFilter);
    if (page > 1) params.set('page', String(page));

    const nextQuery = params.toString();
    const currentQuery = searchParams.toString();
    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
    }
  }, [debouncedSearch, tierFilter, page, pathname, router, searchParams]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const setTierFilter = useCallback((value: PlansCatalogTierFilter) => {
    setTierFilterState(value);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState('');
    setTierFilterState('ALL');
    setPage(1);
  }, []);

  const queryFilters = useMemo(
    () => ({
      page,
      limit: DEFAULT_PAGE_LIMIT,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(tierFilter !== 'ALL' ? { tierType: tierFilter } : {}),
    }),
    [page, debouncedSearch, tierFilter],
  );

  return {
    searchQuery,
    setSearchQuery,
    tierFilter,
    setTierFilter,
    page,
    setPage,
    limit: DEFAULT_PAGE_LIMIT,
    queryFilters,
    hasActiveFilters: searchQuery !== '' || tierFilter !== 'ALL',
    resetFilters,
  };
}
