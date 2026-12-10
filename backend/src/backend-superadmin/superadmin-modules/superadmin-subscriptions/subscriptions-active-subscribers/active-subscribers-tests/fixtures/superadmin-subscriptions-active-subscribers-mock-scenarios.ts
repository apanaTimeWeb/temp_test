// RESPONSIBILITY: Mock scenario catalog for subscriptions-active-subscribers tests (canonical 8 states).
// FLOW: unit tests + harness -> superadmin-subscriptions-active-subscribers-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export const ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS: readonly SuperadminActiveSubscriberRecord[] = [
  {
    id: 'sub-act-01',
    tenant: 'Takshila Central Library',
    plan: 'Enterprise',
    cycle: 'Yearly',
    mrr: 4999,
    status: 'Paid',
    phone: '+919800000001',
    email: 'accounts@takshila.org',
    billingContact: 'Aarav Mehta',
  },
  {
    id: 'sub-act-02',
    tenant: 'Nalanda Study Hub',
    plan: 'Pro',
    cycle: 'Monthly',
    mrr: 1999,
    status: 'Due Soon',
    phone: '+919800000002',
    email: 'finance@nalanda.org',
    billingContact: 'Priya Sharma',
  },
  {
    id: 'sub-act-03',
    tenant: 'Saraswati Reading Room',
    plan: 'Pro',
    cycle: 'Monthly',
    mrr: 1999,
    status: 'Overdue',
    phone: '+919800000003',
    email: 'billing@saraswati.in',
    billingContact: 'Rohan Verma',
  },
  {
    id: 'sub-act-04',
    tenant: 'Vikramshila Scholars',
    plan: 'Starter',
    cycle: 'Monthly',
    mrr: 999,
    status: 'Overdue',
    email: 'admin@vikramshila.in',
    billingContact: 'Neha Gupta',
  },
  {
    id: 'sub-act-05',
    tenant: 'Gurukul Elite Academy',
    plan: 'Enterprise',
    cycle: 'Yearly',
    mrr: 6499,
    status: 'Paid',
    phone: '+919800000005',
    email: 'cfo@gurukul.edu',
    billingContact: 'Vikram Singh',
  },
  {
    id: 'sub-act-06',
    tenant: 'Chanakya Civil Desk',
    plan: 'Pro',
    cycle: 'Monthly',
    mrr: 1999,
    status: 'Due Soon',
    phone: '+919800000006',
    email: 'desk@chanakya.co.in',
    billingContact: 'Kiran Patel',
  },
  {
    id: 'sub-act-07',
    tenant: 'Bodhi Learning Campus',
    plan: 'Enterprise',
    cycle: 'Yearly',
    mrr: 4999,
    status: 'Overdue',
    phone: '+919800000007',
    email: 'treasury@bodhi.org',
    billingContact: 'Ananya Nair',
  },
  {
    id: 'sub-act-08',
    tenant: 'Aryabhatta Study Zone',
    plan: 'Starter',
    cycle: 'Monthly',
    mrr: 999,
    status: 'Paid',
    phone: '+919800000008',
    email: 'owner@aryabhatta.in',
    billingContact: 'Siddharth Rao',
  },
];

// Canonical backend 8-state mock scenario catalog (Rule 20 / Gate 9): ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT.
export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [{ id: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Resource not found.', data: null, error: 'NOT_FOUND', errorCode: 'SUBSCRIPTIONS.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'id', message: 'id must be a UUID.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
