// RESPONSIBILITY: Pure DTO normalization helpers for billing_revenue_reports.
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

export const DEFAULT_REVENUE_KPIS: BillingRevenueKpiSummary = {
  monthlyCollectionsInr: 0,
  annualRevenueInr: 0,
  annualGstInr: 0,
  overdue0To30Inr: 0,
  overdue0To30Count: 0,
  overdue31PlusInr: 0,
  overdue31PlusCount: 0,
};

export function mapOverdueRecords(rawItems: unknown[]): OverdueTenantRecord[] {
  return rawItems.map((raw, idx) => {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    return {
      id: String(r.invoiceId ?? r.libraryId ?? idx),
      tenant: String(r.tenant ?? 'Library Tenant'),
      invoiceId: String(r.invoiceId ?? '—'),
      daysOverdue: Number(r.daysOverdue ?? 0),
      amount: Number(r.outstandingAmount ?? r.amount ?? 0),
      contact: String(r.contact ?? '').trim() || '—',
      phone: typeof r.phone === 'string' ? r.phone.trim() : '',
    };
  });
}

export function mapRevenueKpis(raw?: Partial<BillingRevenueKpiSummary>): BillingRevenueKpiSummary {
  if (!raw) return DEFAULT_REVENUE_KPIS;
  return {
    monthlyCollectionsInr: Number(raw.monthlyCollectionsInr ?? 0),
    annualRevenueInr: Number(raw.annualRevenueInr ?? 0),
    annualGstInr: Number(raw.annualGstInr ?? 0),
    overdue0To30Inr: Number(raw.overdue0To30Inr ?? 0),
    overdue0To30Count: Number(raw.overdue0To30Count ?? 0),
    overdue31PlusInr: Number(raw.overdue31PlusInr ?? 0),
    overdue31PlusCount: Number(raw.overdue31PlusCount ?? 0),
  };
}
