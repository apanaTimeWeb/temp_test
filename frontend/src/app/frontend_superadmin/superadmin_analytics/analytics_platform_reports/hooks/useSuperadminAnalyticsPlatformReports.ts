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
  SuperadminAnalyticsPlatformReportsFilters,
  PlatformReportTableRecord,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import { readPlatformReportsCacheScope } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsScope';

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
    queryFn: async () => {
      const res = await fetchPlatformReportsOverview(filters);
      if (!res.success) throw new Error(res.message || 'Failed to load platform reports');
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
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matches =
          item.libraryName.toLowerCase().includes(q) ||
          item.libraryCode.toLowerCase().includes(q) ||
          item.adminName.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [reportData?.items, filters.status, filters.plan, filters.paymentStatus, filters.searchQuery]);

  const updateFilter = useCallback((key: keyof SuperadminAnalyticsPlatformReportsFilters, val: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_PLATFORM_REPORTS_FILTERS);
    setSearchInput('');
  }, []);

  const exportMutation = useMutation({
    mutationFn: async (format: ExportFormatType) => {
      const sig = JSON.stringify({ format, filters });
      if (exportIntentRef.current?.sig !== sig) exportIntentRef.current = { sig, key: createIdempotencyKey() };
      const res = await requestPlatformReportExport({ format, filters, idempotencyKey: exportIntentRef.current.key });
      if (!res.success) throw new Error(res.message || 'Failed to export platform report');
      exportIntentRef.current = null;
      return res;
    },
  });

  const exportReport = useCallback(
    async (format: ExportFormatType) => (await exportMutation.mutateAsync(format)).data?.report,
    [exportMutation],
  );

  return {
    filters, searchInput, setSearchInput, handleSearchChange, updateFilter, resetFilters,
    reportData, filteredRecords, isPending, isFetching, isError, error, refetch, exportReport,
    selectedRecord, setSelectedRecord, isExportModalOpen, setIsExportModalOpen,
  };
}
