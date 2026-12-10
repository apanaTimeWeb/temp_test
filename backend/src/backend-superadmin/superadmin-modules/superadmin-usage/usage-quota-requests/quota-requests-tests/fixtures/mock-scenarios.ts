// RESPONSIBILITY: Superadmin module artifact for mock-scenarios.ts.
import type { QuotaRequestRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

export const USAGE_QUOTA_REQUESTS_MOCK_SCENARIOS: readonly QuotaRequestRecord[] = [
  {
    id: 'qr-001',
    libraryId: '20000000-0000-4000-8000-000000000002',
    libraryName: 'Nalanda Study Hub',
    resourceType: 'MEMBERS',
    currentLimit: 500,
    requestedLimit: 800,
    approvedLimit: null,
    addonFeeMonthlyInr: 0,
    status: 'PENDING',
    requestedAt: '2026-06-12T08:00:00.000Z',
  },
  {
    id: 'qr-002',
    libraryId: '20000000-0000-4000-8000-000000000003',
    libraryName: 'Saraswati Reading Room',
    resourceType: 'STORAGE_GB',
    currentLimit: 25,
    requestedLimit: 100,
    approvedLimit: null,
    addonFeeMonthlyInr: 0,
    status: 'PENDING',
    requestedAt: '2026-06-12T09:00:00.000Z',
  },
];
