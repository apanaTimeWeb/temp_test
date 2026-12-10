// RESPONSIBILITY: Framework-free domain rules/models for usage-overview (read model).
// FLOW: SuperadminUsageOverviewAnalyticsRepository | SuperadminUsageOverviewResponseMapper -> superadmin-usage-overview-read-model.domain.ts

import type {
  LibraryUsageRecord,
  SystemUsageAggregates,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export function computeSystemUsageAggregates(
  libraries: readonly LibraryUsageRecord[],
): SystemUsageAggregates {
  let totalBranchesUsed = 0;
  let totalBranchesLimit = 0;
  let totalMembersUsed = 0;
  let totalMembersLimit = 0;
  let totalStorageUsedGb = 0;
  let totalStorageLimitGb = 0;
  let warningOrCriticalCount = 0;
  let exceededCount = 0;
  let pendingQuotaRequestsCount = 0;

  for (const lib of libraries) {
    totalBranchesUsed += lib.branchUsage.current;
    totalBranchesLimit += lib.branchUsage.limit;
    totalMembersUsed += lib.memberUsage.current;
    totalMembersLimit += lib.memberUsage.limit;
    totalStorageUsedGb += lib.storageUsage.current;
    totalStorageLimitGb += lib.storageUsage.limit;
    if (lib.hasPendingRequest) pendingQuotaRequestsCount += 1;

    const metrics = [
      lib.branchUsage,
      lib.adminUsage,
      lib.staffUsage,
      lib.memberUsage,
      lib.storageUsage,
      lib.smsUsage,
      lib.whatsappUsage,
      lib.emailUsage,
      lib.apiUsage,
      lib.exportUsage,
      lib.backupUsage,
      lib.fileUploadUsage,
    ];
    if (metrics.some((m) => m.status === 'EXCEEDED_100')) exceededCount += 1;
    else if (metrics.some((m) => m.status === 'WARNING_80' || m.status === 'CRITICAL_90')) {
      warningOrCriticalCount += 1;
    }
  }

  return Object.freeze({
    totalLibraries: libraries.length,
    totalBranchesUsed,
    totalBranchesLimit,
    totalMembersUsed,
    totalMembersLimit,
    totalStorageUsedGb: Math.round(totalStorageUsedGb * 100) / 100,
    totalStorageLimitGb: Math.round(totalStorageLimitGb * 100) / 100,
    warningOrCriticalCount,
    exceededCount,
    pendingQuotaRequestsCount,
  });
}
