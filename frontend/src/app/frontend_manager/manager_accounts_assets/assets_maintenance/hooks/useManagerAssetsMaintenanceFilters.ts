'use client';
// RESPONSIBILITY: URL-synchronized filter state with 300ms debounced search for assets_maintenance.
import { useManagerAssetsMaintenanceDebounce } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceDebounce';
import { useCallback, useEffect, useState } from 'react';

export function useManagerAssetsMaintenanceFilters() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hydrated, setHydrated] = useState(false);

  const debouncedSearchQuery = useManagerAssetsMaintenanceDebounce(searchQuery);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('status')) setStatusFilter(params.get('status') ?? 'all');
    if (params.get('priority')) setPriorityFilter(params.get('priority') ?? 'all');
    if (params.get('type')) setTypeFilter(params.get('type') ?? 'all');
    if (params.get('q')) setSearchQuery(params.get('q') ?? '');
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const setOrDel = (k: string, v: string, def = '') => {
      if (v && v !== def) params.set(k, v);
      else params.delete(k);
    };
    setOrDel('status', statusFilter, 'all');
    setOrDel('priority', priorityFilter, 'all');
    setOrDel('type', typeFilter, 'all');
    setOrDel('q', debouncedSearchQuery.trim());
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [hydrated, statusFilter, priorityFilter, typeFilter, debouncedSearchQuery]);

  const resetFilters = useCallback(() => {
    setStatusFilter('all');
    setPriorityFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
  }, []);

  return {
    statusFilter, setStatusFilter,
    priorityFilter, setPriorityFilter,
    typeFilter, setTypeFilter,
    searchQuery, setSearchQuery,
    debouncedSearchQuery,
    resetFilters,
  };
}
