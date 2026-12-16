// hooks/useSuperadminAnalyticsBillingReports.ts
// RESPONSIBILITY: Logic and query orchestration for Superadmin Billing Reports.
// DATA FLOW: API -> useSuperadminAnalyticsBillingReports.ts -> SuperadminAnalyticsBillingReportsMain -> UI View

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_BILLING_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/api/superadmin_analytics_billing_reports.query_keys';
import {
  fetchBillingReportsOverview,
  requestBillingReportExport,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/api/superadmin_analytics_billing_reports.api';
import { DEFAULT_BILLING_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/constants/SuperadminAnalyticsBillingReportsConstants';
import type {
  ExportFormatType,
  SuperadminAnalyticsBillingReportsFilters,
  BillingReportTableRecord,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';

export function useSuperadminAnalyticsBillingReports() {
  const [filters, setFilters] = useState<SuperadminAnalyticsBillingReportsFilters>(
    DEFAULT_BILLING_REPORTS_FILTERS
  );
  const [searchInput, setSearchInput] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<BillingReportTableRecord | null>(null);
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

  const { data: response, isPending, isFetching, isError, error, refetch } = useQuery({
    queryKey: SUPERADMIN_BILLING_REPORTS_QUERY_KEYS.overview(queryFilters as unknown as Record<string, unknown>),
    queryFn: async () => {
      const res = await fetchBillingReportsOverview(filters);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load billing reports');
      }
      return res;
    },
  });

  const reportData = response?.data;

  const filteredRecords = useMemo(() => {
    if (!reportData?.items) return [];
    return reportData.items.filter((item) => {
      if (filters.paymentStatus !== 'ALL' && item.paymentStatus !== filters.paymentStatus) return false;
      if (filters.plan !== 'ALL' && item.planName !== filters.plan) return false;
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matches =
          item.invoiceNumber.toLowerCase().includes(q) ||
          item.libraryName.toLowerCase().includes(q) ||
          item.transactionId.toLowerCase().includes(q) ||
          item.paymentMethod.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [reportData?.items, filters.paymentStatus, filters.plan, filters.searchQuery]);

  const updateFilter = useCallback((key: keyof SuperadminAnalyticsBillingReportsFilters, val: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_BILLING_REPORTS_FILTERS);
    setSearchInput('');
  }, []);

  const exportMutation = useMutation({
    mutationFn: async (format: ExportFormatType) => {
      const res = await requestBillingReportExport({
        format,
        filters,
        idempotencyKey: createIdempotencyKey(),
      });
      if (!res.success) {
        throw new Error(res.message || 'Failed to export billing report');
      }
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
