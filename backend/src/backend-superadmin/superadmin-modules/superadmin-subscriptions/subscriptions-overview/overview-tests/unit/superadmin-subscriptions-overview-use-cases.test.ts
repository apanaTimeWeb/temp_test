// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-overview-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { createSubscriptionsOverviewHarness } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-tests/harness/subscriptions-overview.harness.js';

test('subscriptions-overview lists 8 seeded states, filters, summarizes KPIs, and emits RAG output', async () => {
  const { orchestrator, superadminActor } = createSubscriptionsOverviewHarness();

  const list = await orchestrator.list(superadminActor, { page: 1, limit: 10 });
  assert.ok('items' in list);
  assert.equal(list.total, 8);
  assert.equal(list.summary.activeCount, 2);
  assert.equal(list.summary.trialCount, 1);
  assert.equal(list.summary.cancelledOrExpiredCount, 2);

  const filtered = await orchestrator.list(superadminActor, { status: 'Grace Period' });
  assert.ok('items' in filtered);
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0]?.libraryName, 'Vikramshila Scholars');

  const rag = await orchestrator.list(superadminActor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Subscriptions Overview/);
  assert.match(rag.document, /Takshila Central Library/);
});

test('subscriptions-overview creates with idempotency, updates with revision conflict check, and applies lifecycle actions', async () => {
  const { orchestrator, stubs, superadminActor } = createSubscriptionsOverviewHarness();

  const created1 = await orchestrator.create(
    superadminActor,
    {
      tenant: 'Patanjali Digital Library',
      email: 'billing@patanjali.edu',
      plan: 'Pro',
      cycle: 'Monthly',
      customPrice: 2499,
      branchesCount: 4,
      isTrial: false,
      couponCode: 'SAVE10',
    },
    'idem-create-1',
  );
  const created2 = await orchestrator.create(
    superadminActor,
    {
      tenant: 'Patanjali Digital Library',
      email: 'billing@patanjali.edu',
      plan: 'Pro',
      cycle: 'Monthly',
      customPrice: 2499,
      branchesCount: 4,
      isTrial: false,
      couponCode: 'SAVE10',
    },
    'idem-create-1',
  );

  assert.equal(created1.subscription.id, created2.subscription.id);
  assert.equal(created1.subscription.discountPercent, 10);

  await assert.rejects(
    () =>
      orchestrator.update(superadminActor, created1.subscription.id, {
        mrr: 2999,
        expectedRevision: 99,
      }),
    /REVISION_MISMATCH/,
  );

  const actioned = await orchestrator.applyAction(superadminActor, {
    subscriptionId: created1.subscription.id,
    plan: 'Enterprise',
    cycle: 'Yearly',
    mrr: 4999,
    status: 'Suspended',
    gracePeriodDays: 5,
    autoRenewal: false,
    reason: 'Manual superadmin hold',
  });
  assert.equal(actioned.subscription.status, 'SUSPENDED');
  assert.equal(actioned.subscription.revision, 1);

  const history = await orchestrator.history(superadminActor, {
    subscriptionId: created1.subscription.id,
    limit: 10,
  });
  assert.equal(history.items.length, 2);
  assert.ok(stubs.auditLog.length >= 2);
  assert.ok(stubs.outboxEvents.length >= 2);
});

test('subscriptions-overview blocks unauthorized actors', async () => {
  const { orchestrator, superadminActor } = createSubscriptionsOverviewHarness();
  await assert.rejects(
    () =>
      orchestrator.list(
        { ...superadminActor, roleId: 'LIBRARY_OWNER' },
        { page: 1, limit: 10 },
      ),
    /ROLE_DENIED/,
  );
});

test('subscriptions-overview fails closed when DataSource is uninitialized and unseeded', async () => {
  const unseededRepo = new SuperadminSubscriptionsOverviewSearchRepository();
  await assert.rejects(
    () => unseededRepo.list({ page: 1, limit: 10 }),
    /DATASOURCE_UNAVAILABLE/,
  );
});
