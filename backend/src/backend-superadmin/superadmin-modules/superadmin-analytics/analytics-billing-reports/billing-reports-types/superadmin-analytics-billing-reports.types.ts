// RESPONSIBILITY: Pure TypeScript interfaces and SQL row types for analytics-billing-reports (Rule 4).
// FLOW: analytics-billing-reports domain/mappers/repositories/services/controllers -> superadmin-analytics-billing-reports.types.ts

export type BillingPaymentStatus = 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED' | 'OVERDUE';
export type BillingCycle = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
export type BillingDateRange = 'today' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'this_year' | 'all_time';
export type BillingExportFormat = 'CSV' | 'JSON';
export type BillingFrontendExportFormat = 'excel' | 'pdf' | 'csv' | 'print' | 'download' | 'json';
export type BillingSortOrder = 'asc' | 'desc';

export interface BillingAnalyticsActorContext {
  readonly actorId: string; readonly roleId: string; readonly permissions: readonly string[];
  readonly requestId?: string; readonly ipAddress?: string;
}

export interface BillingAnalyticsFilterInput {
  readonly libraryId?: string; readonly branchId?: string; readonly plan?: string;
  readonly status?: string; readonly adminId?: string; readonly paymentStatus?: string;
  readonly dateRange?: BillingDateRange; readonly searchQuery?: string;
  readonly page?: number; readonly limit?: number; readonly sortBy?: string;
  readonly sortOrder?: BillingSortOrder; readonly startDate?: string; readonly endDate?: string;
}

export interface BillingAnalyticsExportInput extends BillingAnalyticsFilterInput {
  readonly exportFormat?: BillingExportFormat; readonly format?: BillingFrontendExportFormat;
  readonly filters?: BillingAnalyticsFilterInput;
}

export interface BillingInvoiceTotalsFilter {
  readonly libraryId?: string; readonly branchId?: string; readonly status?: string;
  readonly adminId?: string; readonly startDate?: string; readonly endDate?: string;
  readonly paymentStatus?: string; readonly plan?: string; readonly searchQuery?: string;
  readonly page?: number; readonly limit?: number; readonly sortBy?: string; readonly sortOrder?: BillingSortOrder;
}

export interface BillingInvoiceTotalsResult { readonly paidMinor: string; readonly totalMinor: string; }

export interface BillingReportPlanWiseIncomeItem {
  readonly planName: string; readonly revenueMinor: number; readonly subscriberCount: number; readonly percentage: number;
}

export interface BillingReportTrendPoint {
  readonly period: string; readonly collectedMinor: number; readonly pendingMinor: number;
}

export interface BillingReportTableRecordItem {
  readonly id: string; readonly invoiceNumber: string; readonly libraryName: string; readonly branchName: string;
  readonly planName: string; readonly billingCycle: BillingCycle; readonly amountMinor: number; readonly taxMinor: number;
  readonly paymentStatus: BillingPaymentStatus; readonly paymentMethod: string; readonly transactionId: string;
  readonly invoiceDate: string; readonly dueDate: string; readonly paidAt: string | null;
}

export interface BillingReportKpis {
  readonly totalRevenueMinor: number; readonly mrrMinor: number; readonly yrrMinor: number;
  readonly pendingInvoicesCount: number; readonly pendingAmountMinor: number;
  readonly failedPaymentsCount: number; readonly failedAmountMinor: number;
  readonly refundsCount: number; readonly refundAmountMinor: number;
  readonly planWiseIncome: BillingReportPlanWiseIncomeItem[];
}

export interface BillingReportFilterOption { readonly id: string; readonly name: string; }

export interface BillingReportFilterOptions {
  readonly libraries: BillingReportFilterOption[]; readonly branches: BillingReportFilterOption[];
  readonly plans: string[]; readonly paymentStatuses: BillingPaymentStatus[]; readonly admins: BillingReportFilterOption[];
}

export interface BillingReportAnalyticsBreakdown {
  readonly totals: BillingInvoiceTotalsResult; readonly kpis: BillingReportKpis;
  readonly revenueTrend: BillingReportTrendPoint[]; readonly currency: string;
}

export interface BillingReportOverviewAggregateResult {
  readonly totals: BillingInvoiceTotalsResult; readonly kpis: BillingReportKpis;
  readonly revenueTrend: BillingReportTrendPoint[]; readonly items: BillingReportTableRecordItem[];
  readonly totalCount: number; readonly filterOptions: BillingReportFilterOptions; readonly currency: string;
}

export interface BillingAnalyticsReportOverview {
  readonly mrrInr: number; readonly arrInr: number; readonly paidMinor: string; readonly totalMinor: string;
  readonly currency: string; readonly collectionEfficiencyPercent: number; readonly generatedAt: string;
  readonly kpis: BillingReportKpis; readonly revenueTrend: BillingReportTrendPoint[];
  readonly items: BillingReportTableRecordItem[]; readonly totalCount: number;
  readonly page?: number; readonly limit?: number; readonly totalPages?: number;
  readonly hasNextPage?: boolean; readonly hasPrevPage?: boolean;
  readonly filterOptions: BillingReportFilterOptions;
}

export interface BillingAnalyticsExportResult {
  readonly exportedAt: string; readonly format: BillingExportFormat; readonly message: string;
  readonly report: BillingAnalyticsReportOverview;
}

export interface BillingReportsRagDocument {
  readonly format: 'rag'; readonly module: 'superadmin-analytics-billing-reports'; readonly document: string;
}

export interface BillingReportExportAuditInput {
  readonly actorId: string; readonly actorRole?: string; readonly requestId?: string; readonly ipAddress?: string;
  readonly libraryId?: string; readonly format: BillingExportFormat; readonly recordCount: number;
  readonly totalCount?: number; readonly reason?: string;
}

export interface InvoiceTotalsSqlRow { readonly paid_minor?: string | null; readonly total_minor?: string | null; }

export interface DetailedKpiSqlRow {
  readonly paid_minor?: string | null; readonly total_minor?: string | null;
  readonly pending_count?: number | string | null; readonly pending_minor?: string | null;
  readonly failed_count?: number | string | null; readonly failed_minor?: string | null;
  readonly refunds_count?: number | string | null; readonly refund_minor?: string | null;
  readonly primary_currency?: string | null;
}

export interface PlanWiseSqlRow {
  readonly plan_name?: string | null; readonly revenue_minor?: string | null; readonly subscriber_count?: number | string | null;
}

export interface TrendSqlRow {
  readonly period?: string | null; readonly collected_minor?: string | null; readonly pending_minor?: string | null;
}

export interface InvoiceItemSqlRow {
  readonly id: string; readonly invoice_number?: string | null; readonly library_name?: string | null;
  readonly billing_name?: string | null; readonly plan_name?: string | null; readonly billing_cycle?: string | null;
  readonly amount_minor?: string | null; readonly tax_minor?: string | null; readonly payment_status?: string | null;
  readonly payment_method?: string | null; readonly transaction_id?: string | null;
  readonly invoice_date?: string | Date | null; readonly due_date?: string | Date | null; readonly paid_at?: string | Date | null;
}

export interface CountSqlRow { readonly total_count?: number | string | null; }
export interface IdNameSqlRow { readonly id: string; readonly name: string; }
export interface NameSqlRow { readonly name: string; }
