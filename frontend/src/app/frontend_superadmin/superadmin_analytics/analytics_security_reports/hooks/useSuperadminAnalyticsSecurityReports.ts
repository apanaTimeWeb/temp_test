// hooks/useSuperadminAnalyticsSecurityReports.ts
// RESPONSIBILITY: Logic and query orchestration for Superadmin Security Reports.
// DATA FLOW: API -> useSuperadminAnalyticsSecurityReports.ts -> SuperadminAnalyticsSecurityReportsMain -> UI View

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_SECURITY_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/api/superadmin_analytics_security_reports.query_keys';
import {
  fetchSecurityReportsOverview,
  requestSecurityReportExport,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/api/superadmin_analytics_security_reports.api';
import { DEFAULT_SECURITY_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/constants/SuperadminAnalyticsSecurityReportsConstants';
import { readSecurityReportsCacheScope } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/utils/SuperadminAnalyticsSecurityReportsScope';
import type {
  ExportFormatType,
  SuperadminAnalyticsSecurityReportsFilters,
  SecurityReportTableRecord,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';

export function useSuperadminAnalyticsSecurityReports() {
  const [filters, setFilters] = useState<SuperadminAnalyticsSecurityReportsFilters>(
    DEFAULT_SECURITY_REPORTS_FILTERS
  );
  const [searchInput, setSearchInput] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<SecurityReportTableRecord | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exportIntentRef = useRef<{ signature: string; key: string } | null>(null);
  const cacheScope = useMemo(() => readSecurityReportsCacheScope(), []);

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
    queryKey: SUPERADMIN_SECURITY_REPORTS_QUERY_KEYS.scopedOverview(
      cacheScope,
      queryFilters as unknown as Record<string, unknown>,
    ),
    queryFn: async () => {
      const res = await fetchSecurityReportsOverview(filters);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load security reports');
      }
      return res;
    },
  });

  const reportData = response?.data;

  const filteredRecords = useMemo(() => {
    return reportData?.items ?? [];
  }, [reportData?.items]);

  const updateFilter = useCallback((key: keyof SuperadminAnalyticsSecurityReportsFilters, val: unknown) => {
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
    }
    setFilters(DEFAULT_SECURITY_REPORTS_FILTERS);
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
      const res = await requestSecurityReportExport({ format, filters, idempotencyKey });
      if (!res.success) {
        throw new Error(res.message || 'Failed to export security report');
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
    updateFilter,
    handleSortChange,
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
