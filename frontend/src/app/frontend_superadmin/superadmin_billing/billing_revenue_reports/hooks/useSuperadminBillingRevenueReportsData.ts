// DATA FLOW: SuperadminBillingOutstandingRevenueReports -> useSuperadminBillingRevenueReportsData -> fetchBillingOutstandingReports API.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchBillingOutstandingReports } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api';
import { SAMPLE_OVERDUE_RECORDS } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/mocks/SuperadminBillingRevenueReportsFixtures';
import type { OverdueTenantRecord } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/types/SuperadminBillingRevenueReportsTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export function useSuperadminBillingRevenueReportsData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [records, setRecords] = useState<OverdueTenantRecord[]>(() =>
    isDemoMode ? SAMPLE_OVERDUE_RECORDS : [],
  );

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
        const payload = (res as { data?: { items?: unknown[] } })?.data;
        const rawItems = Array.isArray(payload?.items) ? payload.items : extractSuperadminArray(res);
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

  return { records, applyLocalLateFee };
}
