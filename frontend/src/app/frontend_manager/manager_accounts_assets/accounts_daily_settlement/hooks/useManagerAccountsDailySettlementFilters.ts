'use client';
// DATA FLOW: URL searchParams + user filter changes -> debounced search, effective API date, and horizon-filtered entries.

import { SETTLEMENT_TIME_HORIZONS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import { useManagerAccountsDailySettlementDebounce } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementDebounce';
import type { ManagerDailySettlementTimeHorizon } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

export function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isWithinSettlementHorizon(
  isoDate: string | undefined,
  horizon: ManagerDailySettlementTimeHorizon,
): boolean {
  if (horizon !== 'this_week' && horizon !== 'this_month') return true;
  if (!isoDate) return false;
  const datePart = isoDate.slice(0, 10);
  const now = new Date();
  if (horizon === 'this_week') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return datePart >= toLocalDateInputValue(start) && datePart <= toLocalDateInputValue(now);
  }
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  return datePart >= monthStart && datePart <= toLocalDateInputValue(now);
}

function parseHorizon(raw: string | null): ManagerDailySettlementTimeHorizon {
  return SETTLEMENT_TIME_HORIZONS.includes(raw as ManagerDailySettlementTimeHorizon)
    ? (raw as ManagerDailySettlementTimeHorizon)
    : 'today';
}

/**
 * @description Owns URL-synced filter state, horizon range resolution, and debounced search input.
 * @dependencies Requires Next.js App Router navigation hooks.
 * @edge-case Uses router.replace to prevent history spam on filter/search changes.
 */
export function useManagerAccountsDailySettlementFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [settlementDate, setSettlementDate] = useState(
    () => searchParams.get('date') || toLocalDateInputValue(new Date()),
  );
  const [timeHorizon, setTimeHorizon] = useState<ManagerDailySettlementTimeHorizon>(
    () => parseHorizon(searchParams.get('horizon')),
  );
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'all');
  const [shiftFilters, setShiftFilters] = useState<string[]>(() => {
    const raw = searchParams.get('shift') || '';
    if (!raw || raw.toLowerCase() === 'all') return [];
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  });

  const debouncedSearch = useManagerAccountsDailySettlementDebounce(searchQuery);

  useEffect(() => {
    // Syncs shareable filter state into URL search params without history stack spam.
    const next = new URLSearchParams(searchParams.toString());
    next.set('horizon', timeHorizon);
    if (timeHorizon === 'custom') next.set('date', settlementDate);
    else next.delete('date');
    if (statusFilter !== 'all') next.set('status', statusFilter);
    else next.delete('status');
    if (shiftFilters.length > 0) next.set('shift', shiftFilters.join(','));
    else next.delete('shift');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim());
    else next.delete('q');
    const nextQuery = next.toString();
    if (nextQuery !== searchParams.toString()) {
      router.replace(`${pathname}${nextQuery ? `?${nextQuery}` : ''}`, { scroll: false });
    }
  }, [timeHorizon, settlementDate, statusFilter, shiftFilters, debouncedSearch, pathname, router, searchParams]);

  const queryDate = useMemo(() => {
    if (timeHorizon === 'all' || timeHorizon === 'this_week' || timeHorizon === 'this_month') return '';
    if (timeHorizon === 'yesterday') {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return toLocalDateInputValue(d);
    }
    if (timeHorizon === 'today') return toLocalDateInputValue(new Date());
    return settlementDate;
  }, [timeHorizon, settlementDate]);

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'all' || shiftFilters.length > 0;

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setStatusFilter('all');
    setShiftFilters([]);
  }, []);

  return {
    settlementDate,
    setSettlementDate,
    timeHorizon,
    setTimeHorizon,
    searchQuery,
    setSearchQuery,
    debouncedSearch,
    statusFilter,
    setStatusFilter,
    shiftFilters,
    setShiftFilters,
    queryDate,
    hasActiveFilters,
    resetFilters,
  };
}
