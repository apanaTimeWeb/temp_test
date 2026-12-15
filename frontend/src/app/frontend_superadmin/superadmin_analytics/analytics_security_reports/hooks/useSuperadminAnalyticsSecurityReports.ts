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
    queryKey: SUPERADMIN_SECURITY_REPORTS_QUERY_KEYS.overview(queryFilters as unknown as Record<string, unknown>),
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
          item.adminEmail.toLowerCase().includes(q) ||
          item.eventType.toLowerCase().includes(q) ||
          item.ipAddress.toLowerCase().includes(q) ||
          item.details.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [reportData?.items, filters.status, filters.plan, filters.paymentStatus, filters.libraryId, filters.searchQuery]);

  const updateFilter = useCallback((key: keyof SuperadminAnalyticsSecurityReportsFilters, val: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_SECURITY_REPORTS_FILTERS);
    setSearchInput('');
  }, []);

  const exportMutation = useMutation({
    mutationFn: async (format: ExportFormatType) => {
      const res = await requestSecurityReportExport({
        format,
        filters,
        idempotencyKey: createIdempotencyKey(),
      });
      if (!res.success) {
        throw new Error(res.message || 'Failed to export security report');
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
