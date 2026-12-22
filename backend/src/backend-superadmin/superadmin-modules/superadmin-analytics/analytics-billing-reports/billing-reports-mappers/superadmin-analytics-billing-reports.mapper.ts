// RESPONSIBILITY: Pure DB-row to domain mappers for analytics-billing-reports (Rule 89).
// FLOW: ReadRepository | AnalyticsRepository -> superadmin-analytics-billing-reports.mapper.ts -> domain items

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';

import type {
  BillingCycle,
  BillingPaymentStatus,
  BillingReportPlanWiseIncomeItem,
  BillingReportTableRecordItem,
  BillingReportTrendPoint,
  InvoiceItemSqlRow,
  PlanWiseSqlRow,
  TrendSqlRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

const VALID_PAYMENT_STATUSES = new Set<string>(SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES);

/**
 * Maps raw plan-wise SQL aggregate rows to typed domain items with share percentages.
 */
export function mapPlanWiseRows(rows: readonly PlanWiseSqlRow[]): BillingReportPlanWiseIncomeItem[] {
  const total = rows.reduce((acc, row) => acc + Number(row.revenue_minor ?? 0), 0);
  return rows.map((row) => {
    const rev = Number(row.revenue_minor ?? 0);
    return {
      planName: row.plan_name ?? 'Custom / Direct',
      revenueMinor: rev,
      subscriberCount: Number(row.subscriber_count ?? 0),
      percentage: total > 0 ? Math.round((rev / total) * 1000) / 10 : 0,
    };
  });
}

/**
 * Maps monthly revenue trend SQL rows to typed domain trend points.
 */
export function mapTrendRows(rows: readonly TrendSqlRow[]): BillingReportTrendPoint[] {
  return rows.map((row) => ({
    period: String(row.period ?? ''),
    collectedMinor: Number(row.collected_minor ?? 0),
    pendingMinor: Number(row.pending_minor ?? 0),
  }));
}

/**
 * Maps invoice ledger SQL rows to pure domain table records without fabricating timestamps.
 */
export function mapInvoiceItemRows(rows: readonly InvoiceItemSqlRow[]): BillingReportTableRecordItem[] {
  return rows.map((row) => {
    const rawStatus = String(row.payment_status ?? 'PENDING').toUpperCase();
    const paymentStatus: BillingPaymentStatus = VALID_PAYMENT_STATUSES.has(rawStatus)
      ? (rawStatus as BillingPaymentStatus)
      : 'PENDING';
    const rawCycle = String(row.billing_cycle ?? 'MONTHLY').toUpperCase();
    const billingCycle: BillingCycle =
      rawCycle === 'YEARLY' ? 'YEARLY' : rawCycle === 'QUARTERLY' || rawCycle === 'HALF_YEARLY' ? 'QUARTERLY' : 'MONTHLY';

    return {
      id: row.id,
      invoiceNumber: row.invoice_number ?? `DRAFT-${row.id.slice(0, 8)}`,
      libraryName: row.library_name ?? 'Platform Tenant',
      branchName: row.billing_name ?? 'Primary HQ',
      planName: row.plan_name ?? 'Custom / Direct',
      billingCycle,
      amountMinor: Number(row.amount_minor ?? 0),
      taxMinor: Number(row.tax_minor ?? 0),
      paymentStatus,
      paymentMethod: row.payment_method ?? 'INVOICE',
      transactionId: row.transaction_id ?? '',
      invoiceDate: row.invoice_date ? new Date(row.invoice_date).toISOString() : '',
      dueDate: row.due_date ? String(row.due_date) : '',
      paidAt: row.paid_at ? new Date(row.paid_at).toISOString() : null,
    };
  });
}
