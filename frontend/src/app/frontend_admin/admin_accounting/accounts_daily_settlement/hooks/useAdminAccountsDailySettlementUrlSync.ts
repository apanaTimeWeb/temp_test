// DATA FLOW: URL searchParams (?tab=&?q=&?branchId=) + 300ms debounce -> filter state for useAdminAccountsDailySettlementState
'use client';

import type { SettlementStatus } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

export type TabFilter = 'ALL' | SettlementStatus;

function parseTabFilter(raw: string | null): TabFilter {
  return raw === 'PENDING_APPROVAL' || raw === 'APPROVED' || raw === 'DISCREPANCY_FLAGGED' ? raw : 'ALL';
}

/** Syncs daily settlement tab, branch, and debounced search filters with URL query parameters. */
export function useAdminAccountsDailySettlementUrlSync() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlTab = parseTabFilter(searchParams.get('tab') ?? searchParams.get('status'));
  const urlQ = searchParams.get('q') ?? '';
  const detailId = searchParams.get('view') === 'detail' ? (searchParams.get('id') ?? null) : null;

  const [tabFilter, setTabFilterState] = useState<TabFilter>(urlTab);
  const [branchFilter, setBranchFilter] = useState<string>(searchParams.get('branchId') ?? 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>(urlQ);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(urlQ.trim());
  const prevUrlTabRef = useRef<TabFilter>(urlTab);
  const prevUrlQRef = useRef<string>(urlQ);

  const updateQueryParam = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === 'ALL') params.delete(key);
        else params.set(key, value);
      }
      const nextQs = params.toString();
      if (nextQs === searchParams.toString()) return;
      router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    if (prevUrlTabRef.current !== urlTab) { prevUrlTabRef.current = urlTab; setTabFilterState(urlTab); }
    if (prevUrlQRef.current !== urlQ) { prevUrlQRef.current = urlQ; setSearchQuery(urlQ); setDebouncedSearch(urlQ.trim()); }
  }, [urlTab, urlQ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchQuery.trim();
      setDebouncedSearch(trimmed);
      if (trimmed !== prevUrlQRef.current.trim()) {
        prevUrlQRef.current = trimmed;
        updateQueryParam({ q: trimmed || undefined });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, updateQueryParam]);

  const setTabFilter = useCallback(
    (next: TabFilter) => {
      setTabFilterState(next);
      prevUrlTabRef.current = next;
      updateQueryParam({ tab: next, status: undefined });
    },
    [updateQueryParam],
  );

  const openDetail = useCallback(
    (id: string) => {
      updateQueryParam({ view: 'detail', id });
    },
    [updateQueryParam],
  );

  const closeDetail = useCallback(() => {
    updateQueryParam({ view: undefined, id: undefined });
  }, [updateQueryParam]);

  return {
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
  };
}
