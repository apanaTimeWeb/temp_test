// RESPONSIBILITY: Module-owned 8-state mock scenario catalog for staff-payroll (Section 20 & Rule 81).
// FLOW: unit tests + harness -> admin-staff-payroll-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

const MOCK_REQUEST_ID = '99999999-9999-4999-8999-999999999999';

export const ADMIN_STAFF_PAYROLL_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: Object.freeze({
    statusCode: HttpStatus.OK,
    success: true,
    message: 'ADMIN.STAFF_PAYROLL_LISTED',
    requestId: MOCK_REQUEST_ID,
    data: [
      Object.freeze({
        id: '00000000-0000-4000-8000-000000000001',
        libraryId: '11111111-1111-4111-8111-111111111111',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Central Campus',
        staffId: '33333333-3333-4333-8333-333333333333',
        staffName: 'Anita Sharma',
        staffCode: 'STF-001',
        roleLabel: 'Floor Manager',
        bankDetails: Object.freeze({ accountNoMasked: 'XXXX4821', ifsc: 'HDFC0001234', bankName: 'HDFC Bank' }),
        payrollMonth: '2026-12',
        grossAmountMinor: '2200000',
        allowancesMinor: '200000',
        deductionsMinor: '100000',
        advanceSalaryDeductionMinor: '50000',
        netAmountMinor: '2050000',
        currency: 'INR',
        status: 'PENDING' as const,
        paymentMethod: null,
        transactionRef: null,
        attendanceStats: Object.freeze({ totalWorkingDays: 26, presentDays: 25, leaveDays: 1, absentDays: 0 }),
        disbursedAt: null,
        revision: 0,
        createdAt: '2026-12-01T09:00:00.000Z',
        updatedAt: '2026-12-01T09:00:00.000Z',
      }),
    ],
    meta: Object.freeze({ total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false }),
  }),
  EMPTY: Object.freeze({
    statusCode: HttpStatus.OK,
    success: true,
    message: 'ADMIN.STAFF_PAYROLL_LISTED',
    requestId: MOCK_REQUEST_ID,
    data: [],
    meta: Object.freeze({ total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false }),
  }),
  UNAUTHORIZED: Object.freeze({ statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID', requestId: MOCK_REQUEST_ID }),
  FORBIDDEN: Object.freeze({ statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Admin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN', requestId: MOCK_REQUEST_ID }),
  NOT_FOUND: Object.freeze({ statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Payroll record not found.', data: null, error: 'NOT_FOUND', errorCode: 'ADMIN.STAFF_PAYROLL.NOT_FOUND', requestId: MOCK_REQUEST_ID }),
  VALIDATION_ERROR: Object.freeze({ statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', requestId: MOCK_REQUEST_ID, validationErrors: [{ field: 'payrollId', message: 'payrollId must be a valid UUID.' }] }),
  SERVER_500: Object.freeze({ statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR', requestId: MOCK_REQUEST_ID }),
  TIMEOUT: Object.freeze({ statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED', requestId: MOCK_REQUEST_ID }),
});
