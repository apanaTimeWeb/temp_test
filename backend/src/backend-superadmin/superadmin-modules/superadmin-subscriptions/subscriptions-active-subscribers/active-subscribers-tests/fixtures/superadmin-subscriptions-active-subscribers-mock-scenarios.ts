// RESPONSIBILITY: 8-state canonical mock scenario catalog for subscriptions-active-subscribers (referenced by AI_REPAIR_SCOPE.md).
// FLOW: Unit tests / offline review -> ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS

import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export type ActiveSubscribersMockScenarioKey =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'internal_error';

export interface ActiveSubscribersMockScenario {
  readonly key: ActiveSubscribersMockScenarioKey;
  readonly httpStatus: number;
  readonly description: string;
  readonly items?: readonly SuperadminActiveSubscriberRecord[];
  readonly errorCode?: string;
}

export const ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS: Readonly<
  Record<ActiveSubscribersMockScenarioKey, ActiveSubscribersMockScenario>
> = Object.freeze({
  ideal: {
    key: 'ideal',
    httpStatus: 200,
    description: 'Populated active subscribers list with KPI summary.',
    items: [
      {
        id: 'sub-act-01',
        tenant: 'Nalanda Central',
        plan: 'Enterprise',
        cycle: 'Yearly',
        mrr: 12000,
        status: 'Paid',
        phone: '+919876543210',
        billingContact: 'accounts@nalanda.example',
      },
      {
        id: 'sub-act-02',
        tenant: 'Saraswati Reading Room',
        plan: 'Pro',
        cycle: 'Monthly',
        mrr: 4500,
        status: 'Overdue',
        phone: '+919876543212',
      },
    ],
  },
  empty: {
    key: 'empty',
    httpStatus: 200,
    description: 'Zero matching active subscribers.',
    items: [],
  },
  loading: {
    key: 'loading',
    httpStatus: 200,
    description: 'In-flight request state represented by client skeleton.',
  },
  validation_error: {
    key: 'validation_error',
    httpStatus: 400,
    description: 'Invalid filter query or bulk WhatsApp dispatch payload.',
    errorCode: 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.INVALID_FILTER',
  },
  unauthorized: {
    key: 'unauthorized',
    httpStatus: 401,
    description: 'Missing or invalid JWT bearer token.',
    errorCode: 'AUTH.UNAUTHORIZED',
  },
  forbidden: {
    key: 'forbidden',
    httpStatus: 403,
    description: 'Missing granular active_subscribers permission.',
    errorCode: 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.PERMISSION_DENIED',
  },
  conflict: {
    key: 'conflict',
    httpStatus: 409,
    description: 'Duplicate bulk WhatsApp batch conflict.',
    errorCode: 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.CONFLICT',
  },
  internal_error: {
    key: 'internal_error',
    httpStatus: 500,
    description: 'PostgreSQL datasource unavailable or query failed.',
    errorCode: 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.QUERY_FAILED',
  },
});
