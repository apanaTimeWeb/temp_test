'use client';
// RESPONSIBILITY: URL-synchronized filter, search, sort, and pagination state for assets_register.

import type { ManagerAssetsRegisterSortField } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { useCallback, useEffect, useState } from 'react';

const ALLOWED_STATUSES = new Set(['all', 'active', 'maintenance', 'disposed']);
const ALLOWED_PAGE_SIZES = new Set([10, 25, 50]);

function readInitialParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(key);
}

export function useManagerAssetsRegisterFilters() {
  const [statusFilter, setStatusFilterState] = useState<string>(() => {
    const raw = readInitialParam('status');
    return raw && ALLOWED_STATUSES.has(raw) ? raw : 'all';
  });
  const [catFilter, setCatFilterState] = useState<string>(() => readInitialParam('category') || 'all');
  const [searchQuery, setSearchQueryState] = useState<string>(() => readInitialParam('q') ?? '');
  const [page, setPageState] = useState<number>(() => {
    const raw = Number.parseInt(readInitialParam('page') ?? '0', 10);
    return Number.isFinite(raw) && raw >= 0 ? raw : 0;
  });
  const [pageSize, setPageSizeState] = useState<number>(() => {
    const raw = Number.parseInt(readInitialParam('limit') ?? '10', 10);
    return ALLOWED_PAGE_SIZES.has(raw) ? raw : 10;
  });
  const [sortField, setSortField] = useState<ManagerAssetsRegisterSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const setOrDel = (k: string, v: string | null) => {
      if (v) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    };
    setOrDel('status', statusFilter !== 'all' ? statusFilter : null);
    setOrDel('category', catFilter !== 'all' ? catFilter : null);
    setOrDel('q', searchQuery.trim() ? searchQuery.trim() : null);
    setOrDel('page', page > 0 ? String(page) : null);
    setOrDel('limit', pageSize !== 10 ? String(pageSize) : null);
    window.history.replaceState(null, '', url.toString());
  }, [statusFilter, catFilter, searchQuery, page, pageSize]);

  const setStatusFilter = useCallback((next: string) => {
    setStatusFilterState(next);
    setPageState(0);
  }, []);

  const setCatFilter = useCallback((next: string) => {
    setCatFilterState(next);
    setPageState(0);
  }, []);

  const setSearchQuery = useCallback((next: string) => {
    setSearchQueryState(next);
    setPageState(0);
  }, []);

  const setPageSize = useCallback((next: number) => {
    setPageSizeState(next);
    setPageState(0);
  }, []);

  const toggleSort = useCallback((field: ManagerAssetsRegisterSortField) => {
    setPageState(0);
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((dir) => (dir === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortDirection('asc');
      return field;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setStatusFilterState('all');
    setCatFilterState('all');
    setSearchQueryState('');
    setSortField(null);
    setSortDirection('asc');
    setPageState(0);
  }, []);

  return {
    statusFilter,
    catFilter,
    searchQuery,
    page,
    pageSize,
    sortField,
    sortDirection,
    setStatusFilter,
    setCatFilter,
    setSearchQuery,
    setPage: setPageState,
    setPageSize,
    toggleSort,
    resetFilters,
  };
}
