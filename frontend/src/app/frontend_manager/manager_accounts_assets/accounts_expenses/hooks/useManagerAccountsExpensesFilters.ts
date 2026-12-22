'use client';
// RESPONSIBILITY: URL-synchronized filter state with 300ms debounced search for accounts_expenses.
import {
  MANAGER_EXPENSES_TIME_HORIZONS,
  type ManagerExpensesTimeHorizon,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { useManagerAccountsExpensesDebounce } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesDebounce';
import { useCallback, useEffect, useState } from 'react';

function parseHorizon(raw: string | null): ManagerExpensesTimeHorizon {
  if (raw && (MANAGER_EXPENSES_TIME_HORIZONS as readonly string[]).includes(raw)) {
    return raw as ManagerExpensesTimeHorizon;
  }
  return 'all';
}

export function useManagerAccountsExpensesFilters() {
  const [catFilter, setCatFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeHorizon, setTimeHorizon] = useState<ManagerExpensesTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [hydrated, setHydrated] = useState(false);

  const debouncedSearchQuery = useManagerAccountsExpensesDebounce(searchQuery);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialCat = params.get('category');
    const initialMode = params.get('mode');
    const initialQ = params.get('q');
    const initialHorizon = params.get('horizon');
    const initialStart = params.get('start');
    const initialEnd = params.get('end');
    if (initialCat) setCatFilter(initialCat);
    if (initialMode) setModeFilter(initialMode);
    if (initialQ) setSearchQuery(initialQ);
    if (initialHorizon) setTimeHorizon(parseHorizon(initialHorizon));
    if (initialStart) setCustomStartDate(initialStart);
    if (initialEnd) setCustomEndDate(initialEnd);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const setOrDelete = (key: string, value: string, defaultValue = '') => {
      if (value && value !== defaultValue) params.set(key, value);
      else params.delete(key);
    };
    setOrDelete('category', catFilter, 'all');
    setOrDelete('mode', modeFilter, 'all');
    setOrDelete('q', debouncedSearchQuery.trim());
    setOrDelete('horizon', timeHorizon, 'all');
    setOrDelete('start', timeHorizon === 'custom' ? customStartDate : '');
    setOrDelete('end', timeHorizon === 'custom' ? customEndDate : '');
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [hydrated, catFilter, modeFilter, debouncedSearchQuery, timeHorizon, customStartDate, customEndDate]);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setCatFilter('all');
    setModeFilter('all');
    setTimeHorizon('all');
    setCustomStartDate('');
    setCustomEndDate('');
  }, []);

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== '' || catFilter !== 'all' || modeFilter !== 'all' || timeHorizon !== 'all',
  );

  return {
    catFilter,
    setCatFilter,
    modeFilter,
    setModeFilter,
    searchQuery,
    setSearchQuery,
    debouncedSearchQuery,
    timeHorizon,
    setTimeHorizon,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    hasActiveFilters,
    resetFilters,
  };
}
