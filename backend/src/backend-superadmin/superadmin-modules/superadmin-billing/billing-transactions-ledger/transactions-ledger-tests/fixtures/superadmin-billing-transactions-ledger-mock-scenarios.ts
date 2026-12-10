// RESPONSIBILITY: Mock scenario catalog for billing-transactions-ledger tests (canonical 8 states).
// FLOW: unit tests + harness -> superadmin-billing-transactions-ledger-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

import type { SuperadminPaymentTransactionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export const TRANSACTIONS_LEDGER_MOCK_SCENARIOS: readonly SuperadminPaymentTransactionRecord[] = [
  {
    id: 'TXN-2026-0001',
    invoiceId: 'INV-2026-0001',
    tenant: 'Takshila Central Library',
    date: '2026-06-01T10:00:00.000Z',
    amount: 5900,
    fee: 118,
    netAmount: 5782,
    method: 'UPI',
    gateway: 'Razorpay',
    utr: 'UTR600001',
    status: 'Success',
  },
  {
    id: 'TXN-2026-0002',
    invoiceId: 'INV-2026-0005',
    tenant: 'Chanakya Civil Desk',
    date: '2026-06-12T10:00:00.000Z',
    amount: 2360,
    fee: 0,
    netAmount: 0,
    method: 'Card',
    gateway: 'Razorpay',
    utr: 'UTR600002',
    status: 'Failed',
    failureReason: 'INSUFFICIENT_FUNDS',
  },
  {
    id: 'TXN-2026-0003',
    invoiceId: 'INV-2026-0006',
    tenant: 'Aryabhatta Study Zone',
    date: '2026-05-25T10:00:00.000Z',
    amount: 1180,
    fee: 24,
    netAmount: 1156,
    method: 'Card',
    gateway: 'Stripe',
    utr: 'UTR600003',
    status: 'Refunded',
  },
];

// Canonical backend 8-state mock scenario catalog (Rule 20 / Gate 9): ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT.
export const SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [{ id: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Resource not found.', data: null, error: 'NOT_FOUND', errorCode: 'BILLING.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'id', message: 'id must be a UUID.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
