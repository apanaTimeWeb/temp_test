// DATA FLOW: SuperadminBillingOutstandingRevenueReports -> useSuperadminBillingRevenueReportsData -> billing_revenue_reports API.
'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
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
import {
  BillingRevenueReportsRequestError,
  formatBillingRevenueReportsErrorTag,
} from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsError';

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
  const tCopy = useTranslations('SUPERADMIN_BILLING_REVENUE_REPORTS');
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
        throw new BillingRevenueReportsRequestError('Failed to load outstanding revenue report', res.statusCode, res.errorCode);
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
      toast.error(tCopy('TOAST_LOAD_ERROR'),
        { id: 'superadmin:billing_revenue_reports:load-error' },
      );
    }
  }, [reportsQuery.error, tCopy]);

  const lateFeeMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      if (!lateFeeKeyRef.current || lateFeeKeyRef.current.invoiceId !== invoiceId) {
        lateFeeKeyRef.current = { invoiceId, key: createIdempotencyKey() };
      }
      const res = await applyBillingLateFee({ invoiceId, feeAmountInr: 500 }, lateFeeKeyRef.current.key);
      if (!res.success) throw new BillingRevenueReportsRequestError('Failed to apply late fee', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: async (_res, invoiceId) => {
      lateFeeKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS.scopedAll(scope) });
      toast.success(tCopy('TOAST_LATE_FEE_OK'), {
        id: `superadmin:billing_revenue_reports:late-fee:${invoiceId}`,
      });
    },
    onError: (err, invoiceId) => {
      toast.error(`${tCopy('TOAST_LATE_FEE_ERR')}${formatBillingRevenueReportsErrorTag(err)}`, {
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
