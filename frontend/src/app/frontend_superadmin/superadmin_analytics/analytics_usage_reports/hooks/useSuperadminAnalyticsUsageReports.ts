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

  const { data: response, isPending, isError, error, refetch } = useQuery({
    queryKey: SUPERADMIN_USAGE_REPORTS_QUERY_KEYS.overview(queryFilters as unknown as Record<string, unknown>),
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
    if (!reportData?.items) return [];
    return reportData.items.filter((item) => {
      if (filters.status !== 'ALL' && item.status !== filters.status) return false;
      if (filters.plan !== 'ALL' && item.plan !== filters.plan) return false;
      if (filters.paymentStatus !== 'ALL' && item.paymentStatus !== filters.paymentStatus) return false;
      if (filters.libraryId !== 'ALL' && item.libraryCode !== filters.libraryId) return false;
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matches =
          item.libraryCode.toLowerCase().includes(q) ||
          item.libraryName.toLowerCase().includes(q) ||
          item.branchName.toLowerCase().includes(q) ||
          item.adminName.toLowerCase().includes(q) ||
          item.adminEmail.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [reportData?.items, filters.status, filters.plan, filters.paymentStatus, filters.libraryId, filters.searchQuery]);

  const updateFilter = useCallback((key: keyof SuperadminAnalyticsUsageReportsFilters, val: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_USAGE_REPORTS_FILTERS);
    setSearchInput('');
  }, []);

  const exportMutation = useMutation({
    mutationFn: async (format: ExportFormatType) => {
      const res = await requestUsageReportExport({
        format,
        filters,
        idempotencyKey: createIdempotencyKey(),
      });
      if (!res.success) {
        throw new Error(res.message || 'Failed to export usage report');
      }
      return res;
    },
  });

  const exportReport = useCallback(
    async (format: ExportFormatType) => {
      await exportMutation.mutateAsync(format);
    },
    [exportMutation],
  );

  return {
    filters,
    searchInput,
    setSearchInput,
    handleSearchChange,
    updateFilter,
    resetFilters,
    reportData,
    filteredRecords,
    isPending,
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
