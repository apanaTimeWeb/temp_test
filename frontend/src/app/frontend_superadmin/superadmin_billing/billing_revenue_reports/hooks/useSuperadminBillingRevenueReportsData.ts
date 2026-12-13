// DATA FLOW: SuperadminBillingOutstandingRevenueReports -> useSuperadminBillingRevenueReportsData -> fetchBillingOutstandingReports API.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchBillingOutstandingReports } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api';
import { SAMPLE_OVERDUE_RECORDS } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/mocks/SuperadminBillingRevenueReportsFixtures';
import type { OverdueTenantRecord } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/types/SuperadminBillingRevenueReportsTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export interface BillingRevenueKpiSummary {
  monthlyCollectionsInr: number;
  annualRevenueInr: number;
  annualGstInr: number;
  overdue0To30Inr: number;
  overdue0To30Count: number;
  overdue31PlusInr: number;
  overdue31PlusCount: number;
}

export function useSuperadminBillingRevenueReportsData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [records, setRecords] = useState<OverdueTenantRecord[]>(() =>
    isDemoMode ? SAMPLE_OVERDUE_RECORDS : [],
  );
  const [kpis, setKpis] = useState<BillingRevenueKpiSummary>({
    monthlyCollectionsInr: 0,
    annualRevenueInr: 0,
    annualGstInr: 0,
    overdue0To30Inr: 0,
    overdue0To30Count: 0,
    overdue31PlusInr: 0,
    overdue31PlusCount: 0,
  });

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchBillingOutstandingReports()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.error || res.message || 'Failed to load outstanding revenue report', {
            id: 'superadmin:billing_revenue_reports:load-error',
          });
          return;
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
        if (rawItems) {
          const mapped: OverdueTenantRecord[] = rawItems.map((raw, idx) => {
            const r = raw as Record<string, unknown>;
            return {
              id: String(r.invoiceId ?? r.libraryId ?? idx),
              tenant: String(r.tenant ?? 'Library Tenant'),
              invoiceId: String(r.invoiceId ?? '—'),
              daysOverdue: Number(r.daysOverdue ?? 0),
              amount: Number(r.outstandingAmount ?? r.amount ?? 0),
              contact: String(r.contact ?? 'Billing Contact'),
              phone: String(r.phone ?? '—'),
            };
          });
          setRecords(mapped);
        }
        if (envelopeData?.kpis) {
          setKpis({
            monthlyCollectionsInr: Number(envelopeData.kpis.monthlyCollectionsInr ?? 0),
            annualRevenueInr: Number(envelopeData.kpis.annualRevenueInr ?? 0),
            annualGstInr: Number(envelopeData.kpis.annualGstInr ?? 0),
            overdue0To30Inr: Number(envelopeData.kpis.overdue0To30Inr ?? 0),
            overdue0To30Count: Number(envelopeData.kpis.overdue0To30Count ?? 0),
            overdue31PlusInr: Number(envelopeData.kpis.overdue31PlusInr ?? 0),
            overdue31PlusCount: Number(envelopeData.kpis.overdue31PlusCount ?? 0),
          });
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load outstanding revenue report', {
            id: 'superadmin:billing_revenue_reports:load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const applyLocalLateFee = useCallback((recordId: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, amount: r.amount + 500 } : r)),
    );
    toast.info('Applied ₹500 standard late penalty to overdue balance.', {
      id: `superadmin:billing_revenue_reports:late-fee:${recordId}`,
    });
  }, []);

  return { records, kpis, applyLocalLateFee };
}
