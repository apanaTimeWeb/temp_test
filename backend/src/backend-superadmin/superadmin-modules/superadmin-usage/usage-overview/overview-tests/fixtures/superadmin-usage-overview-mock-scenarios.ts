// RESPONSIBILITY: Mock scenario catalog for usage-overview tests (canonical 8 states).
// FLOW: unit tests + harness -> superadmin-usage-overview-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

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

// Canonical backend 8-state mock scenario catalog (Rule 20 / Gate 9): ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT.
export const SUPERADMIN_USAGE_OVERVIEW_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [{ id: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Resource not found.', data: null, error: 'NOT_FOUND', errorCode: 'USAGE.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'id', message: 'id must be a UUID.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
