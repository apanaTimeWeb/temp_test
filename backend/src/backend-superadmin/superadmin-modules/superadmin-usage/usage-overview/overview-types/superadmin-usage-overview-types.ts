// RESPONSIBILITY: Type definitions for usage-overview.
// FLOW: SuperadminUsageOverviewAnalyticsRepository | SuperadminUsageOverviewAuthorizationService | SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewLibraryUsageDetailResponseDto | +9 more -> superadmin-usage-overview-types.ts

export type QuotaSeverity = 'NORMAL' | 'WARNING_80' | 'CRITICAL_90' | 'EXCEEDED_100';
export type OveragePolicy = 'HARD_STOP' | 'UPGRADE_REQUIRED' | 'ADDON_ACTIVE';

export interface ResourceMetric {
  readonly current: number;
  readonly limit: number;
  readonly unit: string;
  readonly status: QuotaSeverity;
  readonly details?: string;
}

export interface LibraryUsageRecord {
  readonly id: string;
  readonly name: string;
  readonly planName: string;
  readonly planId: string;
  readonly branchUsage: ResourceMetric;
  readonly adminUsage: ResourceMetric;
  readonly staffUsage: ResourceMetric;
  readonly memberUsage: ResourceMetric;
  readonly storageUsage: ResourceMetric;
  readonly smsUsage: ResourceMetric;
  readonly whatsappUsage: ResourceMetric;
  readonly emailUsage: ResourceMetric;
  readonly apiUsage: ResourceMetric;
  readonly exportUsage: ResourceMetric;
  readonly backupUsage: ResourceMetric;
  readonly fileUploadUsage: ResourceMetric;
  readonly overagePolicy: OveragePolicy;
  readonly hasPendingRequest: boolean;
  readonly pendingRequestNote?: string;
}

export interface SystemUsageAggregates {
  readonly totalLibraries: number;
  readonly totalBranchesUsed: number;
  readonly totalBranchesLimit: number;
  readonly totalMembersUsed: number;
  readonly totalMembersLimit: number;
  readonly totalStorageUsedGb: number;
  readonly totalStorageLimitGb: number;
  readonly warningOrCriticalCount: number;
  readonly exceededCount: number;
  readonly pendingQuotaRequestsCount: number;
}

export interface UsageOverviewActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}
