// DATA FLOW: SuperadminBillingOutstandingRevenueReports -> useSuperadminBillingRevenueReportsData -> fetchBillingOutstandingReports API.
'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  applyBillingLateFee,
  fetchBillingOutstandingReports,
} from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.query_keys';
import type { OverdueTenantRecord } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/types/SuperadminBillingRevenueReportsTypes';

export interface BillingRevenueKpiSummary {
  monthlyCollectionsInr: number;
  annualRevenueInr: number;
  annualGstInr: number;
  overdue0To30Inr: number;
  overdue0To30Count: number;
  overdue31PlusInr: number;
  overdue31PlusCount: number;
}

const DEFAULT_KPIS: BillingRevenueKpiSummary = {
  monthlyCollectionsInr: 0,
  annualRevenueInr: 0,
  annualGstInr: 0,
  overdue0To30Inr: 0,
  overdue0To30Count: 0,
  overdue31PlusInr: 0,
  overdue31PlusCount: 0,
};

export function useSuperadminBillingRevenueReportsData() {
  const queryClient = useQueryClient();
  const lateFeeKeyRef = useRef<{ invoiceId: string; key: string } | null>(null);

  const reportsQuery = useQuery({
    queryKey: SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS.list(),
    queryFn: async () => {
      const res = await fetchBillingOutstandingReports();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.error || res.message || 'Failed to load outstanding revenue report');
      }
      const envelopeData = (res as {
        data?: {
          items?: unknown[];
          projection?: { items?: unknown[] };
          kpis?: Partial<BillingRevenueKpiSummary>;
        };
      })?.data;
      const rawItems = Array.isArray(envelopeData?.projection?.items)
        ? envelopeData.projection.items
        : Array.isArray(envelopeData?.items)
          ? envelopeData.items
          : extractSuperadminArray(res);
      const records: OverdueTenantRecord[] = Array.isArray(rawItems)
        ? rawItems.map((raw, idx) => {
            const r = raw as Record<string, unknown>;
            return {
              id: String(r.invoiceId ?? r.libraryId ?? idx),
              tenant: String(r.tenant ?? 'Library Tenant'),
              invoiceId: String(r.invoiceId ?? '—'),
              daysOverdue: Number(r.daysOverdue ?? 0),
              amount: Number(r.outstandingAmount ?? r.amount ?? 0),
              contact: String(r.contact ?? '').trim() || '—',
              phone: typeof r.phone === 'string' ? r.phone.trim() : '',
            };
          })
        : [];
      const kpis: BillingRevenueKpiSummary = envelopeData?.kpis
        ? {
            monthlyCollectionsInr: Number(envelopeData.kpis.monthlyCollectionsInr ?? 0),
            annualRevenueInr: Number(envelopeData.kpis.annualRevenueInr ?? 0),
            annualGstInr: Number(envelopeData.kpis.annualGstInr ?? 0),
            overdue0To30Inr: Number(envelopeData.kpis.overdue0To30Inr ?? 0),
            overdue0To30Count: Number(envelopeData.kpis.overdue0To30Count ?? 0),
            overdue31PlusInr: Number(envelopeData.kpis.overdue31PlusInr ?? 0),
            overdue31PlusCount: Number(envelopeData.kpis.overdue31PlusCount ?? 0),
          }
        : DEFAULT_KPIS;
      return { records, kpis };
    },
  });

  // Intentionally notify only when reportsQuery.error transitions to a new error.
  useEffect(() => {
    if (reportsQuery.error) {
      toast.error(
        reportsQuery.error instanceof Error
          ? reportsQuery.error.message
          : 'Failed to load outstanding revenue report',
        { id: 'superadmin:billing_revenue_reports:load-error' },
      );
    }
  }, [reportsQuery.error]);

  const lateFeeMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      if (!lateFeeKeyRef.current || lateFeeKeyRef.current.invoiceId !== invoiceId) {
        lateFeeKeyRef.current = { invoiceId, key: createIdempotencyKey() };
      }
      const res = await applyBillingLateFee(
        { invoiceId, feeAmountInr: 500 },
        lateFeeKeyRef.current.key,
      );
      if (!res.success) {
        throw new Error(res.error || res.message || 'Failed to apply late fee');
      }
      return res;
    },
    onSuccess: async (_res, invoiceId) => {
      lateFeeKeyRef.current = null;
      await queryClient.invalidateQueries({
        queryKey: SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS.all,
      });
      toast.success('Applied ₹500 late penalty and persisted to database.', {
        id: `superadmin:billing_revenue_reports:late-fee:${invoiceId}`,
      });
    },
    onError: (err, invoiceId) => {
      toast.error(err instanceof Error ? err.message : 'Failed to apply late fee', {
        id: `superadmin:billing_revenue_reports:late-fee-error:${invoiceId}`,
      });
    },
  });

  const applyLateFee = useCallback(
    async (invoiceId: string) => {
      try {
        await lateFeeMutation.mutateAsync(invoiceId);
      } catch {
        // Error toast already handled in lateFeeMutation.onError
      }
    },
    [lateFeeMutation],
  );

  const records = useMemo(() => reportsQuery.data?.records ?? [], [reportsQuery.data]);
  const kpis = reportsQuery.data?.kpis ?? DEFAULT_KPIS;

  return {
    records,
    kpis,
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
