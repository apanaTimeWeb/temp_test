// RESPONSIBILITY: Local domain and persistence interfaces for analytics-usage-reports (Rule 0A.2, Rule 89).
// FLOW: analytics-usage-reports services/repositories/mappers/controllers -> superadmin-analytics-usage-reports-types.ts

import type {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_DATE_RANGES,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_STATUSES,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_UI_EXPORT_FORMATS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';

export type UsageAnalyticsExportFormat =
  (typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS)[number];
export type UsageAnalyticsUiExportFormat =
  (typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_UI_EXPORT_FORMATS)[number];
export type UsageAnalyticsDateRange =
  (typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_DATE_RANGES)[number];
export type UsageTableStatus =
  (typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_STATUSES)[number];
export type UsageTablePaymentStatus =
  (typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_PAYMENT_STATUSES)[number];

export interface SuperadminUsageReportsActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface UsageMetricsFilter {
  readonly libraryId?: string;
  readonly adminId?: string;
  readonly branchId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly status?: string;
  readonly plan?: string;
  readonly paymentStatus?: string;
  readonly searchQuery?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly sortBy?: string;
  readonly sortOrder?: 'asc' | 'desc';
}

export interface UsageAnalyticsExportInput extends UsageMetricsFilter {
  readonly dateRange?: UsageAnalyticsDateRange;
  readonly exportFormat?: UsageAnalyticsExportFormat;
  readonly format?: UsageAnalyticsUiExportFormat;
  readonly filters?: UsageMetricsFilter & { readonly dateRange?: UsageAnalyticsDateRange };
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface UsageMetricsRawResult {
  readonly totalApiCalls30d: number;
  readonly databaseBytes: number;
}

export interface UsageConsumptionBreakdownItem {
  readonly label: string;
  readonly used: number;
  readonly limit: number;
  readonly unit: string;
  readonly percentage: number;
}

export interface UsageReportKpis {
  readonly totalMembers: number;
  readonly totalStaff: number;
  readonly activeBranches: number;
  readonly storageUsedGb: number;
  readonly storageQuotaGb: number;
  readonly apiCallsCount: number;
  readonly smsConsumed: number;
  readonly whatsappConsumed: number;
  readonly consumptionBreakdown: readonly UsageConsumptionBreakdownItem[];
}

export interface UsageTrendPoint {
  readonly period: string;
  readonly apiCalls: number;
  readonly storageGb: number;
  readonly messagingCount: number;
}

export interface UsageReportTableRecord {
  readonly id: string;
  readonly libraryCode: string;
  readonly libraryName: string;
  readonly branchName: string;
  readonly plan: string;
  readonly status: UsageTableStatus;
  readonly paymentStatus: UsageTablePaymentStatus;
  readonly adminName: string;
  readonly adminEmail: string;
  readonly membersCount: number;
  readonly staffCount: number;
  readonly storageMb: number;
  readonly apiCalls: number;
  readonly smsCount: number;
  readonly whatsappCount: number;
  readonly lastActiveDate: string;
}

export interface UsageFilterOptionItem {
  readonly id: string;
  readonly name: string;
}

export interface UsageReportFilterOptions {
  readonly libraries: readonly UsageFilterOptionItem[];
  readonly branches: readonly UsageFilterOptionItem[];
  readonly plans: readonly string[];
  readonly statuses: readonly string[];
  readonly paymentStatuses: readonly string[];
  readonly admins: readonly UsageFilterOptionItem[];
}

export interface UsageAnalyticsAggregateResult {
  readonly kpis: UsageReportKpis;
  readonly usageTrends: readonly UsageTrendPoint[];
  readonly items: readonly UsageReportTableRecord[];
  readonly totalCount: number;
  readonly page: number;
  readonly limit: number;
}

export interface UsageReportOverviewResult {
  readonly totalApiCalls30d: number;
  readonly totalStorageUsedGb: number;
  readonly generatedAt: string;
  readonly kpis: UsageReportKpis;
  readonly usageTrends: readonly UsageTrendPoint[];
  readonly items: readonly UsageReportTableRecord[];
  readonly totalCount: number;
  readonly page: number;
  readonly limit: number;
  readonly filterOptions: UsageReportFilterOptions;
}

export interface UsageExportAuditInput {
  readonly actorId: string;
  readonly actorRole?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
  readonly libraryId?: string;
  readonly format: UsageAnalyticsExportFormat;
  readonly recordCount: number;
  readonly totalMatchedCount: number;
}

export interface UsageExportAuditResult {
  readonly auditId: string;
  readonly outboxId: string;
  readonly eventId: string;
  readonly eventType: string;
}

export interface UsageKpiRow {
  readonly active_branches?: number | string | null;
  readonly total_members_cap?: number | string | null;
  readonly total_staff_cap?: number | string | null;
  readonly storage_quota_bytes?: number | string | null;
  readonly sms_cap?: number | string | null;
  readonly whatsapp_cap?: number | string | null;
}

export interface UsageTrendRow {
  readonly period?: string | null;
  readonly api_calls?: number | string | null;
  readonly messaging_count?: number | string | null;
}

export interface UsageItemRow {
  readonly id: string;
  readonly code?: string | null;
  readonly name?: string | null;
  readonly branch_name?: string | null;
  readonly owner_name?: string | null;
  readonly contact_email?: string | null;
  readonly status?: string | null;
  readonly plan_name?: string | null;
  readonly member_limit?: number | string | null;
  readonly staff_limit?: number | string | null;
  readonly storage_limit_bytes?: number | string | null;
  readonly sms_credits?: number | string | null;
  readonly whatsapp_credits?: number | string | null;
  readonly payment_status?: string | null;
  readonly api_calls?: number | string | null;
  readonly last_active_at?: string | Date | null;
}
