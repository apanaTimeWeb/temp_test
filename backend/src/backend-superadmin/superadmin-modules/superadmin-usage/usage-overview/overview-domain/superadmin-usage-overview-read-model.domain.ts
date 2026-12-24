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
  let totalAdminsUsed = 0;
  let totalAdminsLimit = 0;
  let totalStaffUsed = 0;
  let totalStaffLimit = 0;
  let totalMembersUsed = 0;
  let totalMembersLimit = 0;
  let totalSeatsUsed = 0;
  let totalSeatsLimit = 0;
  let totalLockersUsed = 0;
  let totalLockersLimit = 0;
  const planSet = new Set<string>();
  let totalStorageUsedGb = 0;
  let totalStorageLimitGb = 0;
  let totalFilesUploaded = 0;
  let totalSmsSent = 0;
  let totalSmsLimit = 0;
  let totalWhatsappSent = 0;
  let totalWhatsappLimit = 0;
  let totalEmailsSent = 0;
  let totalEmailsLimit = 0;
  let totalApiCallsMonthly = 0;
  let totalBackupsHealthyCount = 0;
  let warningOrCriticalCount = 0;
  let exceededCount = 0;
  let pendingQuotaRequestsCount = 0;

  for (const lib of libraries) {
    totalBranchesUsed += lib.branchUsage.current;
    totalBranchesLimit += lib.branchUsage.limit;
    totalAdminsUsed += lib.adminUsage.current;
    totalAdminsLimit += lib.adminUsage.limit;
    totalStaffUsed += lib.staffUsage.current;
    totalStaffLimit += lib.staffUsage.limit;
    totalMembersUsed += lib.memberUsage.current;
    totalMembersLimit += lib.memberUsage.limit;
    totalSeatsUsed += lib.seatUsage?.current ?? 0;
    totalSeatsLimit += lib.seatUsage?.limit ?? 0;
    totalLockersUsed += lib.lockerUsage?.current ?? 0;
    totalLockersLimit += lib.lockerUsage?.limit ?? 0;
    if (lib.planName && lib.planName.trim().length > 0 && lib.planName !== 'Unassigned') {
      planSet.add(lib.planName.trim());
    }
    totalStorageUsedGb += lib.storageUsage.current;
    totalStorageLimitGb += lib.storageUsage.limit;
    totalFilesUploaded += Number(lib.fileUploadUsage?.fileCount ?? lib.fileUploadUsage.current ?? 0);
    totalSmsSent += lib.smsUsage.current;
    totalSmsLimit += lib.smsUsage.limit;
    totalWhatsappSent += lib.whatsappUsage.current;
    totalWhatsappLimit += lib.whatsappUsage.limit;
    const emailRaw = lib.emailUsage as { sentCount?: number; monthlyLimit?: number; current: number; limit: number };
    totalEmailsSent += Number(emailRaw.sentCount ?? emailRaw.current ?? 0);
    totalEmailsLimit += Number(emailRaw.monthlyLimit ?? emailRaw.limit ?? 0);
    const apiRaw = lib.apiUsage as { monthlyCalls?: number; current: number };
    totalApiCallsMonthly += Number(apiRaw.monthlyCalls ?? apiRaw.current ?? 0);
    const backupRaw = lib.backupUsage as { snapshotCount?: number; backupStatus?: string; current: number };
    if (!backupRaw.backupStatus || backupRaw.backupStatus === 'HEALTHY') {
      totalBackupsHealthyCount += Number(backupRaw.snapshotCount ?? backupRaw.current ?? 0);
    }
    if (lib.hasPendingRequest) pendingQuotaRequestsCount += 1;

    const metrics = [
      lib.branchUsage,
      lib.adminUsage,
      lib.staffUsage,
      lib.memberUsage,
      ...(lib.seatUsage ? [lib.seatUsage] : []),
      ...(lib.lockerUsage ? [lib.lockerUsage] : []),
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

  const roundedStorageUsed = Math.round(totalStorageUsedGb * 100) / 100;
  const roundedStorageLimit = Math.round(totalStorageLimitGb * 100) / 100;

  return Object.freeze({
    totalLibraries: libraries.length,
    totalBranchesUsed,
    totalBranchesLimit,
    totalAdminsUsed,
    totalAdminsLimit,
    totalStaffUsed,
    totalStaffLimit,
    totalMembersUsed,
    totalMembersLimit,
    totalSeatsUsed,
    totalSeatsLimit,
    totalLockersUsed,
    totalLockersLimit,
    availablePlans: Object.freeze(Array.from(planSet).sort((a, b) => a.localeCompare(b))),
    totalStorageUsedGb: roundedStorageUsed,
    totalStorageLimitGb: roundedStorageLimit,
    totalStorageGbUsed: roundedStorageUsed,
    totalStorageGbLimit: roundedStorageLimit,
    totalFilesUploaded,
    totalSmsSent,
    totalSmsLimit,
    totalWhatsappSent,
    totalWhatsappLimit,
    totalEmailsSent,
    totalEmailsLimit,
    totalApiCallsMonthly,
    totalBackupsHealthyCount,
    warningOrCriticalCount,
    exceededCount,
    exceededLibrariesCount: exceededCount,
    pendingQuotaRequestsCount,
    pendingRequestsCount: pendingQuotaRequestsCount,
  });
}
