// hooks/useSuperadminAnalyticsPlatformReports.ts
// RESPONSIBILITY: Logic and query orchestration for Superadmin Platform Reports.
// DATA FLOW: API -> useSuperadminAnalyticsPlatformReports.ts -> SuperadminAnalyticsPlatformReportsMain -> UI View

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_PLATFORM_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/api/superadmin_analytics_platform_reports.query_keys';
import {
  fetchPlatformReportsOverview,
  requestPlatformReportExport,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/api/superadmin_analytics_platform_reports.api';
import { DEFAULT_PLATFORM_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/constants/SuperadminAnalyticsPlatformReportsConstants';
import type {
  ExportFormatType,
  PlatformReportsOverviewData,
  SuperadminAnalyticsPlatformReportsFilters,
  PlatformReportTableRecord,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import { readPlatformReportsCacheScope } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsScope';

export interface PlatformExportResult {
  readonly report?: PlatformReportsOverviewData;
  readonly message?: string;
}

export function useSuperadminAnalyticsPlatformReports() {
  const cacheScope = useMemo(() => readPlatformReportsCacheScope(), []);
  const exportIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const [filters, setFilters] = useState<SuperadminAnalyticsPlatformReportsFilters>(DEFAULT_PLATFORM_REPORTS_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<PlatformReportTableRecord | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current); }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text);
    exportIntentRef.current = null;
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setFilters((prev) => ({ ...prev, searchQuery: text, page: 1 }));
    }, 300);
  }, []);

  const queryFilters = useMemo(() => ({ ...filters, searchQuery: filters.searchQuery }), [filters]);

  const { data: response, isPending, isFetching, isError, error, refetch } = useQuery({
    queryKey: SUPERADMIN_PLATFORM_REPORTS_QUERY_KEYS.scopedOverview(
      cacheScope,
      queryFilters as unknown as Record<string, unknown>,
    ),
    queryFn: async () => fetchPlatformReportsOverview(filters),
  });

  const reportData = response?.data;
  // Authoritative server-filtered & paginated records (no client-side re-filtering on paged slices).
  const filteredRecords: PlatformReportTableRecord[] = reportData?.items ?? [];

  const updateFilter = useCallback((key: keyof SuperadminAnalyticsPlatformReportsFilters, val: unknown) => {
    exportIntentRef.current = null;
    setFilters((prev) => (key === 'page' ? { ...prev, page: Number(val) } : { ...prev, [key]: val, page: 1 }));
  }, []);

  const handleSortChange = useCallback((sortBy: string) => {
    exportIntentRef.current = null;
    setFilters((prev) => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    exportIntentRef.current = null;
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    setFilters(DEFAULT_PLATFORM_REPORTS_FILTERS);
    setSearchInput('');
  }, []);

  const exportMutation = useMutation({
    mutationFn: async (format: ExportFormatType) => {
      const sig = JSON.stringify({ format, filters });
      if (exportIntentRef.current?.sig !== sig) exportIntentRef.current = { sig, key: createIdempotencyKey() };
      const res = await requestPlatformReportExport({ format, filters, idempotencyKey: exportIntentRef.current.key });
      exportIntentRef.current = null;
      return res;
    },
  });

  const exportReport = useCallback(async (format: ExportFormatType): Promise<PlatformExportResult> => {
    const res = await exportMutation.mutateAsync(format);
    return { report: res.data?.report, message: res.data?.message };
  }, [exportMutation]);

  return {
    filters, searchInput, setSearchInput, handleSearchChange, updateFilter, handleSortChange, resetFilters,
    reportData, filteredRecords, isPending, isFetching, isError, error, refetch, exportReport,
    selectedRecord, setSelectedRecord, isExportModalOpen, setIsExportModalOpen,
  };
}
