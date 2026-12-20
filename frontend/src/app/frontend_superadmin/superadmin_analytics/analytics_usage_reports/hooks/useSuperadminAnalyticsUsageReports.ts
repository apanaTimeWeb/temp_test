// hooks/useSuperadminAnalyticsUsageReports.ts
// RESPONSIBILITY: Logic and query orchestration for Superadmin Usage Reports.
// DATA FLOW: API -> useSuperadminAnalyticsUsageReports.ts -> SuperadminAnalyticsUsageReportsMain -> UI View

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USAGE_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/api/superadmin_analytics_usage_reports.query_keys';
import {
  fetchUsageReportsOverview,
  requestUsageReportExport,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/api/superadmin_analytics_usage_reports.api';
import { DEFAULT_USAGE_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/constants/SuperadminAnalyticsUsageReportsConstants';
import { readUsageReportsCacheScope } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsScope';
import type {
  ExportFormatType,
  SuperadminAnalyticsUsageReportsFilters,
  UsageReportTableRecord,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';

export function useSuperadminAnalyticsUsageReports() {
  const [filters, setFilters] = useState<SuperadminAnalyticsUsageReportsFilters>(
    DEFAULT_USAGE_REPORTS_FILTERS
  );
  const [searchInput, setSearchInput] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<UsageReportTableRecord | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exportIntentRef = useRef<{ signature: string; key: string } | null>(null);
  const cacheScope = useMemo(() => readUsageReportsCacheScope(), []);

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text);
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    searchDebounceRef.current = setTimeout(() => {
      setFilters((prev) => ({ ...prev, searchQuery: text, page: 1 }));
    }, 300);
  }, []);

  const queryFilters = useMemo(
    () => ({
      ...filters,
      searchQuery: filters.searchQuery,
    }),
    [filters]
  );

  const { data: response, isPending, isFetching, isError, error, refetch } = useQuery({
    queryKey: SUPERADMIN_USAGE_REPORTS_QUERY_KEYS.scopedOverview(
      cacheScope,
      queryFilters as unknown as Record<string, unknown>,
    ),
    queryFn: async () => {
      const res = await fetchUsageReportsOverview(filters);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load usage reports');
      }
      return res;
    },
  });

  const reportData = response?.data;

  const filteredRecords = useMemo(() => {
    return reportData?.items ?? [];
  }, [reportData?.items]);

  const updateFilter = useCallback((key: keyof SuperadminAnalyticsUsageReportsFilters, val: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  }, []);

  const handleSortChange = useCallback((sortBy: string) => {
    setFilters((prev) => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
    setFilters(DEFAULT_USAGE_REPORTS_FILTERS);
    setSearchInput('');
  }, []);

  const exportMutation = useMutation({
    mutationFn: async (format: ExportFormatType) => {
      const signature = JSON.stringify({ format, filters });
      const idempotencyKey =
        exportIntentRef.current?.signature === signature
          ? exportIntentRef.current.key
          : createIdempotencyKey();
      exportIntentRef.current = { signature, key: idempotencyKey };
      const res = await requestUsageReportExport({ format, filters, idempotencyKey });
      if (!res.success) {
        throw new Error(res.message || 'Failed to export usage report');
      }
      exportIntentRef.current = null;
      return res;
    },
  });

  const exportReport = useCallback(
    async (format: ExportFormatType) => {
      const res = await exportMutation.mutateAsync(format);
      return res.data?.report;
    },
    [exportMutation],
  );

  return {
    filters,
    searchInput,
    setSearchInput,
    handleSearchChange,
    handleSortChange,
    updateFilter,
    resetFilters,
    reportData,
    filteredRecords,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
    exportReport,
    selectedRecord,
    setSelectedRecord,
    isExportModalOpen,
    setIsExportModalOpen,
  };
}
