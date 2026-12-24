// RESPONSIBILITY: Pure TypeScript interfaces and SQL row types for analytics-platform-reports (Rule 4).
// FLOW: analytics-platform-reports domain/mappers/repositories/services/controllers -> superadmin-analytics-platform-reports.types.ts

export type PlatformAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'CHURNED';
export type PlatformPaymentStatus = 'PAID' | 'PENDING' | 'FAILED' | 'OVERDUE';
export type PlatformDateRange = 'today' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'this_year' | 'all_time';
export type PlatformExportFormat = 'CSV' | 'JSON';
export type PlatformFrontendExportFormat = 'excel' | 'pdf' | 'csv' | 'print' | 'download' | 'json';
export type PlatformSortOrder = 'asc' | 'desc';

export interface PlatformAnalyticsActorContext {
  readonly actorId: string; readonly roleId: string; readonly permissions: readonly string[];
  readonly requestId?: string; readonly ipAddress?: string;
}

export interface PlatformAnalyticsFilterInput {
  readonly libraryId?: string; readonly branchId?: string; readonly plan?: string;
  readonly status?: string; readonly adminId?: string; readonly paymentStatus?: string;
  readonly dateRange?: PlatformDateRange; readonly searchQuery?: string;
  readonly page?: number; readonly limit?: number; readonly sortBy?: string;
  readonly sortOrder?: PlatformSortOrder; readonly startDate?: string; readonly endDate?: string;
}

export interface PlatformAnalyticsExportInput extends PlatformAnalyticsFilterInput {
  readonly exportFormat?: PlatformExportFormat; readonly format?: PlatformFrontendExportFormat;
  readonly filters?: PlatformAnalyticsFilterInput;
}

export interface PlatformLibraryLifecycleFilter {
  readonly libraryId?: string; readonly branchId?: string; readonly adminId?: string;
  readonly startDate?: string; readonly endDate?: string; readonly status?: string;
  readonly plan?: string; readonly paymentStatus?: string; readonly searchQuery?: string;
  readonly page?: number; readonly limit?: number; readonly sortBy?: string; readonly sortOrder?: PlatformSortOrder;
  readonly endExclusive?: boolean;
}

export interface PlatformLibraryLifecycleCounts {
  readonly activeCount: number; readonly churnedCount: number; readonly totalCount: number;
}

export interface PlatformReportKpis {
  readonly totalLibraries: number; readonly totalBranches: number; readonly activeAccounts: number;
  readonly activeAccountsRate: number; readonly growthRate: number; readonly accountCreations: number;
  readonly accountCancellations: number; readonly churnRate: number;
}

export interface PlatformGrowthTimelinePoint {
  readonly period: string; readonly newLibraries: number; readonly newBranches: number; readonly activeTotal: number;
}

export interface PlatformStatusDistributionItem {
  readonly status: PlatformAccountStatus; readonly count: number; readonly percentage: number;
}

export interface PlatformLibraryReportItem {
  readonly id: string; readonly libraryName: string; readonly libraryCode: string; readonly branchCount: number;
  readonly city: string; readonly state: string; readonly adminName: string; readonly adminEmail: string;
  readonly plan: string; readonly status: PlatformAccountStatus; readonly paymentStatus: PlatformPaymentStatus;
  readonly createdDate: string; readonly lastActiveDate: string;
}

export interface PlatformFilterOption { readonly id: string; readonly name: string; }

export interface PlatformFilterOptions {
  readonly libraries: PlatformFilterOption[]; readonly branches: PlatformFilterOption[];
  readonly plans: string[]; readonly statuses: PlatformAccountStatus[];
  readonly paymentStatuses: PlatformPaymentStatus[]; readonly admins: PlatformFilterOption[];
}

export interface PlatformAnalyticsBreakdown {
  readonly counts: PlatformLibraryLifecycleCounts; readonly kpis: PlatformReportKpis;
  readonly growthTimeline: PlatformGrowthTimelinePoint[]; readonly statusDistribution: PlatformStatusDistributionItem[];
}

export interface PlatformAnalyticsReportOverview {
  readonly activeLibraries: number; readonly netRetentionPercent: number; readonly churnRatePercent: number;
  readonly generatedAt: string; readonly kpis: PlatformReportKpis;
  readonly growthTimeline: PlatformGrowthTimelinePoint[]; readonly statusDistribution: PlatformStatusDistributionItem[];
  readonly items: PlatformLibraryReportItem[]; readonly totalCount: number; readonly filterOptions: PlatformFilterOptions;
  readonly page?: number; readonly limit?: number; readonly totalPages?: number;
  readonly hasNextPage?: boolean; readonly hasPrevPage?: boolean;
}

export interface PlatformAnalyticsExportResult {
  readonly exportedAt: string; readonly format: PlatformExportFormat; readonly message: string;
  readonly report: PlatformAnalyticsReportOverview;
}

export interface PlatformReportsRagDocument {
  readonly format: 'rag'; readonly module: 'superadmin-analytics-platform-reports'; readonly document: string;
}

export interface PlatformReportExportAuditInput {
  readonly actorId: string; readonly actorRole?: string; readonly requestId?: string; readonly ipAddress?: string;
  readonly libraryId?: string; readonly format: PlatformExportFormat; readonly recordCount: number;
  readonly totalCount?: number; readonly reason?: string;
}

export interface LibraryLifecycleSqlRow {
  readonly active_cnt?: number | string | null; readonly churned_cnt?: number | string | null;
  readonly total_cnt?: number | string | null; readonly total_branches?: number | string | null;
  readonly new_30d_cnt?: number | string | null; readonly prior_30d_cnt?: number | string | null;
}

export interface PlatformGrowthSqlRow {
  readonly period?: string | null; readonly new_libraries?: number | string | null;
  readonly new_branches?: number | string | null; readonly active_total?: number | string | null;
}

export interface PlatformStatusSqlRow { readonly status_group?: string | null; readonly cnt?: number | string | null; }

export interface PlatformLibraryItemSqlRow {
  readonly id: string; readonly name?: string | null; readonly code?: string | null;
  readonly city?: string | null; readonly state?: string | null; readonly owner_name?: string | null;
  readonly contact_email?: string | null; readonly plan_name?: string | null;
  readonly branch_count?: number | string | null; readonly branch_limit?: number | string | null;
  readonly status?: string | null; readonly payment_status?: string | null;
  readonly created_at?: string | Date | null; readonly updated_at?: string | Date | null;
}

export interface CountSqlRow { readonly total_count?: number | string | null; }
export interface IdNameSqlRow { readonly id: string; readonly name: string; }
export interface NameSqlRow { readonly name: string; }
