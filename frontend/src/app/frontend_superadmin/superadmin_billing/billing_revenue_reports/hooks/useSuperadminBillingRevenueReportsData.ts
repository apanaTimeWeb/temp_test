// DATA FLOW: SuperadminBillingOutstandingRevenueReports -> useSuperadminBillingRevenueReportsData -> billing_revenue_reports API.
'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import {
  applyBillingLateFee,
  fetchBillingOutstandingReports,
  type BillingOutstandingFilterParams,
} from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api';
import {
  SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS,
  type BillingRevenueReportsQueryScope,
} from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.query_keys';
import { extractBillingRevenueReportsArray } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsEnvelope';
import {
  DEFAULT_REVENUE_KPIS,
  mapOverdueRecords,
  mapRevenueKpis,
  type BillingRevenueKpiSummary,
} from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsMappers';

export type { BillingRevenueKpiSummary };

function readSessionScope(): BillingRevenueReportsQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminBillingRevenueReportsData(filters?: BillingOutstandingFilterParams) {
  const queryClient = useQueryClient();
  const scope = useMemo(() => readSessionScope(), []);
  const lateFeeKeyRef = useRef<{ invoiceId: string; key: string } | null>(null);
  const stableFilters = useMemo<BillingOutstandingFilterParams>(
    () => ({
      ...(filters?.agingBucket ? { agingBucket: filters.agingBucket } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
    }),
    [filters?.agingBucket, filters?.status],
  );

  const reportsQuery = useQuery({
    queryKey: SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS.scopedList(scope, stableFilters),
    queryFn: async () => {
      const hasFilters = Boolean(stableFilters.agingBucket || stableFilters.status);
      const res = hasFilters
        ? await fetchBillingOutstandingReports(stableFilters)
        : await fetchBillingOutstandingReports();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.error || res.message || 'Failed to load outstanding revenue report');
      }
      const data = (res as { data?: { kpis?: Partial<BillingRevenueKpiSummary> } })?.data;
      return {
        records: mapOverdueRecords(extractBillingRevenueReportsArray(res)),
        kpis: mapRevenueKpis(data?.kpis),
      };
    },
  });

  useEffect(() => {
    if (reportsQuery.error) {
      toast.error('Failed to load outstanding revenue report',
        { id: 'superadmin:billing_revenue_reports:load-error' },
      );
    }
  }, [reportsQuery.error]);

  const lateFeeMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      if (!lateFeeKeyRef.current || lateFeeKeyRef.current.invoiceId !== invoiceId) {
        lateFeeKeyRef.current = { invoiceId, key: createIdempotencyKey() };
      }
      const res = await applyBillingLateFee({ invoiceId, feeAmountInr: 500 }, lateFeeKeyRef.current.key);
      if (!res.success) throw new Error(res.error || res.message || 'Failed to apply late fee');
      return res;
    },
    onSuccess: async (_res, invoiceId) => {
      lateFeeKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS.scopedAll(scope) });
      toast.success('Applied late penalty and persisted to database.', {
        id: `superadmin:billing_revenue_reports:late-fee:${invoiceId}`,
      });
    },
    onError: (err, invoiceId) => {
      toast.error('Failed to apply late fee', {
        id: `superadmin:billing_revenue_reports:late-fee-error:${invoiceId}`,
      });
    },
  });

  const applyLateFee = useCallback(async (invoiceId: string) => {
    try { await lateFeeMutation.mutateAsync(invoiceId); } catch { /* handled in onError */ }
  }, [lateFeeMutation]);

  return {
    records: useMemo(() => reportsQuery.data?.records ?? [], [reportsQuery.data]),
    kpis: reportsQuery.data?.kpis ?? DEFAULT_REVENUE_KPIS,
    isLoading: reportsQuery.isPending,
    isFetching: reportsQuery.isFetching,
    isError: reportsQuery.isError,
    error: reportsQuery.error,
    refetch: reportsQuery.refetch,
    isApplyingLateFee: lateFeeMutation.isPending,
    applyingInvoiceId: lateFeeMutation.isPending ? (lateFeeMutation.variables ?? null) : null,
    applyLateFee,
  };
}
