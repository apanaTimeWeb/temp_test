'use client';
// RESPONSIBILITY: URL-synchronized filter state with 300ms debounced search for accounts_seat_gap_report.
import {
  MANAGER_SEAT_GAP_TIME_HORIZONS,
  type ManagerSeatGapTimeHorizon,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import { useManagerAccountsSeatGapReportDebounce } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportDebounce';
import { useCallback, useEffect, useState } from 'react';

function parseHorizon(raw: string | null): ManagerSeatGapTimeHorizon {
  if (raw && (MANAGER_SEAT_GAP_TIME_HORIZONS as readonly string[]).includes(raw)) {
    return raw as ManagerSeatGapTimeHorizon;
  }
  return 'all';
}

export function useManagerAccountsSeatGapReportFilters() {
  const [timeHorizon, setTimeHorizon] = useState<ManagerSeatGapTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [floorFilter, setFloorFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hydrated, setHydrated] = useState(false);

  const debouncedSearchQuery = useManagerAccountsSeatGapReportDebounce(searchQuery);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('horizon')) setTimeHorizon(parseHorizon(params.get('horizon')));
    if (params.get('start')) setCustomStartDate(params.get('start') ?? '');
    if (params.get('end')) setCustomEndDate(params.get('end') ?? '');
    if (params.get('shift')) setShiftFilter(params.get('shift') ?? 'all');
    if (params.get('status')) setStatusFilter(params.get('status') ?? 'all');
    if (params.get('floor')) setFloorFilter(params.get('floor') ?? 'all');
    if (params.get('q')) setSearchQuery(params.get('q') ?? '');
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const setOrDel = (key: string, val: string, def = '') => {
      if (val && val !== def) params.set(key, val);
      else params.delete(key);
    };
    setOrDel('horizon', timeHorizon, 'all');
    setOrDel('start', timeHorizon === 'custom' ? customStartDate : '');
    setOrDel('end', timeHorizon === 'custom' ? customEndDate : '');
    setOrDel('shift', shiftFilter, 'all');
    setOrDel('status', statusFilter, 'all');
    setOrDel('floor', floorFilter, 'all');
    setOrDel('q', debouncedSearchQuery.trim());
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [hydrated, timeHorizon, customStartDate, customEndDate, shiftFilter, statusFilter, floorFilter, debouncedSearchQuery]);

  const resetFilters = useCallback(() => {
    setTimeHorizon('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setShiftFilter('all');
    setStatusFilter('all');
    setFloorFilter('all');
    setSearchQuery('');
  }, []);

  return {
    timeHorizon, setTimeHorizon,
    customStartDate, setCustomStartDate,
    customEndDate, setCustomEndDate,
    shiftFilter, setShiftFilter,
    statusFilter, setStatusFilter,
    floorFilter, setFloorFilter,
    searchQuery, setSearchQuery,
    debouncedSearchQuery,
    resetFilters,
  };
}
