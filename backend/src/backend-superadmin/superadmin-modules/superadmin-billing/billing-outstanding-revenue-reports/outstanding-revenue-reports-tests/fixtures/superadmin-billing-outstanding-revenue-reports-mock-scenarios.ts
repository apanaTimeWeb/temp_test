// RESPONSIBILITY: Mock scenario catalog for billing-outstanding-revenue-reports tests (canonical 8 states).
// FLOW: unit tests + harness -> superadmin-billing-outstanding-revenue-reports-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export const OUTSTANDING_REVENUE_MOCK_SCENARIOS: readonly OutstandingRevenueBucketRecord[] = [
  {
    libraryId: '20000000-0000-4000-8000-000000000002',
    tenant: 'Nalanda Study Hub',
    invoiceId: 'INV-2026-0002',
    dueDate: '2026-06-10',
    daysOverdue: 5,
    agingBucket: '0-7d',
    outstandingAmount: 2360,
    status: 'Overdue',
  },
  {
    libraryId: '20000000-0000-4000-8000-000000000004',
    tenant: 'Vikramshila Scholars',
    invoiceId: 'INV-2026-0004',
    dueDate: '2026-05-25',
    daysOverdue: 21,
    agingBucket: '8-30d',
    outstandingAmount: 680,
    status: 'Partially Paid',
  },
  {
    libraryId: '20000000-0000-4000-8000-000000000005',
    tenant: 'Chanakya Civil Desk',
    invoiceId: 'INV-2026-0005',
    dueDate: '2026-04-28',
    daysOverdue: 48,
    agingBucket: '31-60d',
    outstandingAmount: 2360,
    status: 'Failed',
  },
];

// Canonical backend 8-state mock scenario catalog (Rule 20 / Gate 9): ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT.
export const SUPERADMIN_BILLING_OUTSTANDING_REVENUE_REPORTS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [{ id: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Resource not found.', data: null, error: 'NOT_FOUND', errorCode: 'BILLING.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'id', message: 'id must be a UUID.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
