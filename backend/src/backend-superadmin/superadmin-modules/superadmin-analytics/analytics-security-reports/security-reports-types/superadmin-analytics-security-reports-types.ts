// RESPONSIBILITY: Local domain and persistence interfaces for analytics-security-reports (Rule 0A.2, Rule 89).
// FLOW: analytics-security-reports services/repositories/mappers/controllers -> superadmin-analytics-security-reports-types.ts

import type {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_DATE_RANGES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENT_TYPES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_UI_EXPORT_FORMATS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

export type SecurityAnalyticsExportFormat = (typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS)[number];
export type SecurityAnalyticsUiExportFormat = (typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_UI_EXPORT_FORMATS)[number];
export type SecurityAnalyticsDateRange = (typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_DATE_RANGES)[number];
export type SecurityAnalyticsEventType = (typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENT_TYPES)[number];
export type SecurityAnalyticsSeverity = (typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES)[number];

export interface SecurityAnalyticsActorContext {
  readonly actorId: string; readonly roleId: string; readonly permissions: readonly string[];
}

export interface SecurityAnalyticsFilterInput {
  readonly libraryId?: string; readonly branchId?: string; readonly plan?: string;
  readonly status?: string; readonly adminId?: string; readonly paymentStatus?: string;
  readonly dateRange?: SecurityAnalyticsDateRange; readonly searchQuery?: string;
  readonly page?: number; readonly limit?: number; readonly sortBy?: string;
  readonly sortOrder?: 'asc' | 'desc'; readonly startDate?: string; readonly endDate?: string;
}

export interface SecurityAnalyticsExportInput extends SecurityAnalyticsFilterInput {
  readonly exportFormat?: SecurityAnalyticsExportFormat; readonly format?: SecurityAnalyticsUiExportFormat;
  readonly filters?: SecurityAnalyticsFilterInput; readonly requestId?: string; readonly ipAddress?: string;
}

export interface SecurityPostureFilter {
  readonly libraryId?: string; readonly adminId?: string; readonly branchId?: string;
  readonly plan?: string; readonly paymentStatus?: string; readonly startDate?: string;
  readonly endDate?: string; readonly status?: string; readonly searchQuery?: string;
  readonly page?: number; readonly limit?: number; readonly sortBy?: string; readonly sortOrder?: 'asc' | 'desc';
}

export interface SecurityPostureMetrics {
  readonly blockedAttempts24h: number; readonly mfaUsers: number; readonly totalUsers: number;
}

export interface SecurityThreatDistributionItem {
  readonly category: string; readonly count: number; readonly percentage: number;
}

export interface SecurityReportKpis {
  readonly totalLogins: number; readonly failedLogins: number; readonly lockedAccounts: number;
  readonly permissionChanges: number; readonly dataExports: number; readonly suspiciousActivities: number;
  readonly threatDistribution: readonly SecurityThreatDistributionItem[];
}

export interface SecurityAuditTrendPoint {
  readonly period: string; readonly successfulLogins: number; readonly failedLogins: number; readonly threatEvents: number;
}

export interface SecurityReportTableRecord {
  readonly id: string; readonly timestamp: string; readonly libraryCode: string; readonly libraryName: string;
  readonly branchName: string; readonly plan: string; readonly status: string; readonly paymentStatus: string;
  readonly adminName: string; readonly adminEmail: string; readonly eventType: SecurityAnalyticsEventType;
  readonly severity: SecurityAnalyticsSeverity; readonly ipAddress: string; readonly location: string; readonly details: string;
}

export interface SecurityFilterOptionItem { readonly id: string; readonly name: string; }

export interface SecurityReportFilterOptions {
  readonly libraries: readonly SecurityFilterOptionItem[]; readonly branches: readonly SecurityFilterOptionItem[];
  readonly plans: readonly string[]; readonly statuses: readonly string[];
  readonly paymentStatuses: readonly string[]; readonly admins: readonly SecurityFilterOptionItem[];
}

export interface SecurityAnalyticsAggregateResult {
  readonly kpis: SecurityReportKpis; readonly auditTrends: readonly SecurityAuditTrendPoint[];
  readonly items: readonly SecurityReportTableRecord[]; readonly totalCount: number;
  readonly page: number; readonly limit: number;
}

export interface SecurityAnalyticsReportOverview {
  readonly blockedAttempts24h: number; readonly mfaAdoptionPercent: number; readonly generatedAt: string;
  readonly kpis: SecurityReportKpis; readonly auditTrends: readonly SecurityAuditTrendPoint[];
  readonly items: readonly SecurityReportTableRecord[]; readonly totalCount: number;
  readonly page: number; readonly limit: number; readonly filterOptions: SecurityReportFilterOptions;
}

export interface SecurityAnalyticsExportResult {
  readonly exportedAt: string; readonly format: SecurityAnalyticsExportFormat; readonly message: string;
  readonly report: SecurityAnalyticsReportOverview;
}

export interface SecurityExportAuditInput {
  readonly actorId: string; readonly actorRole?: string; readonly requestId?: string; readonly ipAddress?: string;
  readonly libraryId?: string; readonly format: SecurityAnalyticsExportFormat;
  readonly recordCount: number; readonly totalMatchedCount: number;
}

export interface SecurityExportAuditResult {
  readonly auditId: string; readonly outboxId: string; readonly eventId: string; readonly eventType: string;
}

export interface SecurityKpiRow {
  readonly total_logins?: number | string | null; readonly failed_logins?: number | string | null;
  readonly locked_accounts?: number | string | null; readonly permission_changes?: number | string | null;
  readonly data_exports?: number | string | null; readonly suspicious_activities?: number | string | null;
}

export interface SecurityTrendRow {
  readonly period?: string | null; readonly successful_logins?: number | string | null;
  readonly failed_logins?: number | string | null; readonly threat_events?: number | string | null;
}

export interface SecurityEventRow {
  readonly id: string; readonly occurred_at?: string | Date | null; readonly ip_address?: string | null;
  readonly event_type?: string | null; readonly severity?: string | null; readonly admin_name?: string | null;
  readonly admin_email?: string | null; readonly library_name?: string | null; readonly library_code?: string | null;
  readonly branch_name?: string | null; readonly plan_name?: string | null; readonly tenant_status?: string | null;
  readonly payment_status?: string | null; readonly location?: string | null; readonly details?: string | null;
}
