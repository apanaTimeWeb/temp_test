// RESPONSIBILITY: Type definitions and repository port for usage-overview.
// FLOW: Controllers/Services/Repositories -> superadmin-usage-overview-types.ts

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
  readonly seatUsage?: ResourceMetric;
  readonly lockerUsage?: ResourceMetric;
  readonly storageUsage: ResourceMetric;
  readonly smsUsage: ResourceMetric;
  readonly whatsappUsage: ResourceMetric;
  readonly emailUsage: ResourceMetric;
  readonly apiUsage: ResourceMetric;
  readonly exportUsage: ResourceMetric;
  readonly backupUsage: ResourceMetric;
  readonly fileUploadUsage: ResourceMetric & { fileCount?: number; fileCountLimit?: number };
  readonly overagePolicy: OveragePolicy;
  readonly hasPendingRequest: boolean;
  readonly pendingRequestNote?: string;
}

export interface SystemUsageAggregates {
  readonly totalLibraries: number;
  readonly totalBranchesUsed: number;
  readonly totalBranchesLimit: number;
  readonly totalAdminsUsed: number;
  readonly totalAdminsLimit: number;
  readonly totalStaffUsed: number;
  readonly totalStaffLimit: number;
  readonly totalMembersUsed: number;
  readonly totalMembersLimit: number;
  readonly totalSeatsUsed?: number;
  readonly totalSeatsLimit?: number;
  readonly totalLockersUsed?: number;
  readonly totalLockersLimit?: number;
  readonly availablePlans?: readonly string[];
  readonly totalStorageUsedGb: number;
  readonly totalStorageLimitGb: number;
  readonly totalStorageGbUsed: number;
  readonly totalStorageGbLimit: number;
  readonly totalFilesUploaded: number;
  readonly totalSmsSent: number;
  readonly totalSmsLimit: number;
  readonly totalWhatsappSent: number;
  readonly totalWhatsappLimit: number;
  readonly totalEmailsSent: number;
  readonly totalEmailsLimit: number;
  readonly totalApiCallsMonthly: number;
  readonly totalBackupsHealthyCount: number;
  readonly warningOrCriticalCount: number;
  readonly exceededCount: number;
  readonly exceededLibrariesCount: number;
  readonly pendingQuotaRequestsCount: number;
  readonly pendingRequestsCount: number;
}

export interface UsageOverviewActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface UsageOverviewListQueryFilters {
  readonly search?: string;
  readonly planTier?: string;
  readonly severity?: 'ALL' | QuotaSeverity;
  readonly overagePolicy?: string;
  readonly hasPendingRequest?: boolean;
  readonly page: number;
  readonly limit: number;
}

export interface UsageOverviewRepositoryPort {
  allAsync(): Promise<readonly LibraryUsageRecord[]>;
  findByIdAsync(libraryId: string): Promise<LibraryUsageRecord | null>;
  listAsync(filters: UsageOverviewListQueryFilters): Promise<{
    items: readonly LibraryUsageRecord[];
    total: number;
    page: number;
    limit: number;
  }>;
}
