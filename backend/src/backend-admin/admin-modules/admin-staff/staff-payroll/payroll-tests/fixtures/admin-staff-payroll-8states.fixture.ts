// RESPONSIBILITY: 8-state canonical test fixture for admin-staff-payroll (Gate 9).
// FLOW: callers in staff-payroll -> admin-staff-payroll-8states.fixture.ts

import { HttpStatus } from '@nestjs/common';

const SAMPLE_PAYROLL_BASE = Object.freeze({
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
  attendanceStats: Object.freeze({ totalWorkingDays: 26, presentDays: 25, leaveDays: 1, absentDays: 0 }),
  revision: 1,
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-05T10:30:00.000Z',
});

export const ADMINSTAFFPAYROLL_8_STATES = Object.freeze({
  empty: Object.freeze({ items: [], total: 0, page: 1, limit: 25 }),
  populated: Object.freeze({
    items: [
      Object.freeze({
        id: '00000000-0000-4000-8000-000000000001',
        ...SAMPLE_PAYROLL_BASE,
        status: 'DISBURSED' as const,
        paymentMethod: 'BANK_TRANSFER',
        transactionRef: 'NEFT20261205001',
        disbursedAt: '2026-12-05T10:30:00.000Z',
      }),
    ],
    total: 1,
    page: 1,
    limit: 25,
  }),
  filtered: Object.freeze({
    items: [
      Object.freeze({
        id: '00000000-0000-4000-8000-000000000002',
        ...SAMPLE_PAYROLL_BASE,
        status: 'PENDING' as const,
        paymentMethod: null,
        transactionRef: null,
        disbursedAt: null,
      }),
    ],
    total: 1,
    page: 1,
    limit: 25,
  }),
  paginated: Object.freeze({ items: [], total: 50, page: 2, limit: 25 }),
  unauthorized: Object.freeze({ statusCode: HttpStatus.UNAUTHORIZED, code: 'AUTH.TOKEN.MISSING' }),
  notFound: Object.freeze({ statusCode: HttpStatus.NOT_FOUND, code: 'RESOURCE.NOT_FOUND' }),
  conflict: Object.freeze({ statusCode: HttpStatus.CONFLICT, code: 'RESOURCE.CONFLICT' }),
  ragProjection: Object.freeze({ format: 'rag', expectedSource: 'admin-staff-payroll' }),
});
