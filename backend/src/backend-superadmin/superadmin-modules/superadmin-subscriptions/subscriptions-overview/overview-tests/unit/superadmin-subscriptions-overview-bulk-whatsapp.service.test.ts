// RESPONSIBILITY: Behavioral unit tests for SuperadminSubscriptionsOverviewBulkWhatsappDispatchService (permission, UUID validation, deduplication, phone check, strict overdue filter).
import test from 'node:test';
import assert from 'node:assert/strict';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import {
  SuperadminSubscriptionsOverviewForbiddenException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { SuperadminSubscriptionsOverviewBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-bulk-whatsapp-dispatch.service.js';
import type {
  OverviewWhatsappDispatchStoragePort,
  SuperadminActorContext,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

const ACTOR: SuperadminActorContext = {
  actorId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  roleId: 'SUPERADMIN',
  permissions: [SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.WHATSAPP_DISPATCH],
  requestId: '33333333-3333-4333-8333-333333333333',
  ipAddress: '127.0.0.1',
};

const mkSub = (
  id: string,
  status: SuperadminSubscriptionViewRecord['status'],
  phone: string | null,
): SuperadminSubscriptionViewRecord => ({
  id,
  libraryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  planId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  libraryName: `Lib ${status}`,
  planName: 'Pro',
  email: 'a@b.co',
  phone,
  billingContact: 'Owner',
  status,
  displayStatus: 'Active',
  billingCycle: 'HALF_YEARLY',
  displayCycle: 'Half-Yearly',
  mrr: 500,
  recurringAmountMinor: '300000',
  currency: 'INR',
  startsAt: '2026-01-01T00:00:00.000Z',
  expiresAt: null,
  renewalDate: null,
  gracePeriodDays: 7,
  autoRenewal: true,
  discountPercent: null,
  branchesCount: 1,
  revision: 1,
  updatedAt: '2026-01-01T00:00:00.000Z',
});

test('BulkWhatsappDispatchService enforces permission and strict UUID validation', async () => {
  const repo: OverviewWhatsappDispatchStoragePort = {
    async findByIdsAsync() { return []; },
    async recordWhatsappBatchAsync() { return { batchId: 'b1', dispatchedCount: 0 }; },
  };
  const svc = new SuperadminSubscriptionsOverviewBulkWhatsappDispatchService(
    new SuperadminSubscriptionsOverviewAuthorizationService(),
    repo,
  );
  await assert.rejects(
    () => svc.execute({ ...ACTOR, permissions: [] }, {}),
    SuperadminSubscriptionsOverviewForbiddenException,
  );
  await assert.rejects(
    () => svc.execute(ACTOR, { subscriberIds: ['not-a-uuid'], templateKey: 'RENEWAL_NOTICE', message: 'Hi' }),
    SuperadminSubscriptionsOverviewValidationException,
  );
});

test('BulkWhatsappDispatchService deduplicates, requires phone, and strictly excludes Trial/Cancelled/Expired/Suspended when includeOverdueOnly', async () => {
  const ids = {
    active: '10000000-0000-4000-8000-000000000001',
    trial: '10000000-0000-4000-8000-000000000002',
    cancelled: '10000000-0000-4000-8000-000000000003',
    expired: '10000000-0000-4000-8000-000000000004',
    suspended: '10000000-0000-4000-8000-000000000005',
    pastDue: '10000000-0000-4000-8000-000000000006',
    grace: '10000000-0000-4000-8000-000000000007',
    pastDueNoPhone: '10000000-0000-4000-8000-000000000008',
  };
  let persistedIds: readonly string[] = [];
  const repo: OverviewWhatsappDispatchStoragePort = {
    async findByIdsAsync() {
      return [
        mkSub(ids.active, 'ACTIVE', '+919999999991'),
        mkSub(ids.trial, 'TRIAL', '+919999999992'),
        mkSub(ids.cancelled, 'CANCELLED', '+919999999993'),
        mkSub(ids.expired, 'EXPIRED', '+919999999994'),
        mkSub(ids.suspended, 'SUSPENDED', '+919999999995'),
        mkSub(ids.pastDue, 'PAST_DUE', '+919999999996'),
        mkSub(ids.grace, 'GRACE_PERIOD', '+919999999997'),
        mkSub(ids.pastDueNoPhone, 'PAST_DUE', null),
      ];
    },
    async recordWhatsappBatchAsync(payload) {
      persistedIds = payload.subscriberIds;
      return { batchId: '44444444-4444-4444-8444-444444444444', dispatchedCount: payload.subscriberIds.length };
    },
  };
  const svc = new SuperadminSubscriptionsOverviewBulkWhatsappDispatchService(
    new SuperadminSubscriptionsOverviewAuthorizationService(),
    repo,
  );
  const res = await svc.execute(ACTOR, {
    subscriberIds: [...Object.values(ids), ids.pastDue],
    templateKey: 'PAYMENT_ALERT',
    message: 'Clear dues',
    includeOverdueOnly: true,
  });
  assert.deepEqual(res.eligibleIds, [ids.pastDue, ids.grace]);
  assert.deepEqual(persistedIds, [ids.pastDue, ids.grace]);
  assert.equal(res.dispatchedCount, 2);
  assert.equal(res.skippedCount, 6);
  assert.equal(res.deliveryMode, 'METADATA_BATCH_MANUAL_WA_LINK');
});
