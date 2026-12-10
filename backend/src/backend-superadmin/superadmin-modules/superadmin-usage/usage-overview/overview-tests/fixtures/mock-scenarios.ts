// RESPONSIBILITY: Superadmin module artifact for mock-scenarios.ts.
import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

function metric(current: number, limit: number, unit: string) {
  const ratio = limit > 0 ? current / limit : 0;
  const status =
    ratio >= 1
      ? ('EXCEEDED_100' as const)
      : ratio >= 0.9
        ? ('CRITICAL_90' as const)
        : ratio >= 0.8
          ? ('WARNING_80' as const)
          : ('NORMAL' as const);
  return { current, limit, unit, status };
}

export const USAGE_OVERVIEW_MOCK_SCENARIOS: readonly LibraryUsageRecord[] = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    name: 'Takshila Central Library',
    planName: 'Enterprise',
    planId: '30000000-0000-4000-8000-000000000001',
    branchUsage: metric(6, 10, 'branches'),
    adminUsage: metric(4, 10, 'admins'),
    staffUsage: metric(18, 50, 'staff'),
    memberUsage: metric(1850, 2000, 'members'),
    storageUsage: metric(42, 100, 'GB'),
    smsUsage: metric(1200, 5000, 'credits'),
    whatsappUsage: metric(3500, 10000, 'credits'),
    emailUsage: metric(4500, 20000, 'emails'),
    apiUsage: metric(120000, 500000, 'calls'),
    exportUsage: metric(18, 100, 'exports'),
    backupUsage: metric(15, 50, 'GB'),
    fileUploadUsage: metric(8, 25, 'GB'),
    overagePolicy: 'ADDON_ACTIVE',
    hasPendingRequest: false,
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    name: 'Nalanda Study Hub',
    planName: 'Pro',
    planId: '30000000-0000-4000-8000-000000000002',
    branchUsage: metric(3, 3, 'branches'),
    adminUsage: metric(2, 3, 'admins'),
    staffUsage: metric(9, 10, 'staff'),
    memberUsage: metric(540, 500, 'members'),
    storageUsage: metric(24, 25, 'GB'),
    smsUsage: metric(950, 1000, 'credits'),
    whatsappUsage: metric(2100, 2000, 'credits'),
    emailUsage: metric(1800, 5000, 'emails'),
    apiUsage: metric(45000, 50000, 'calls'),
    exportUsage: metric(10, 25, 'exports'),
    backupUsage: metric(9, 10, 'GB'),
    fileUploadUsage: metric(4, 5, 'GB'),
    overagePolicy: 'UPGRADE_REQUIRED',
    hasPendingRequest: true,
    pendingRequestNote: 'Requested +300 member quota expansion',
  },
];
