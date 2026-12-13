// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-active-subscribers-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.js';
import { createActiveSubscribersHarness } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-tests/harness/subscriptions-active-subscribers.harness.js';

test('active-subscribers lists 8 seeded subscribers, filters overdue, computes KPIs, and emits RAG format', async () => {
  const { queryService, searchRepository, superadminActor } = createActiveSubscribersHarness();

  const all = await queryService.execute(superadminActor, { page: 1, limit: 10 });
  assert.ok('items' in all);
  assert.equal(all.total, 8);
  assert.equal(all.summary.paidCount, 3);
  assert.equal(all.summary.dueSoonCount, 2);
  assert.equal(all.summary.overdueCount, 3);
  assert.equal(all.summary.whatsappReachableCount, 7);

  const overdueWithPhone = searchRepository.searchOverdueWithPhone();
  assert.equal(overdueWithPhone.length, 2);

  const rag = await queryService.execute(superadminActor, { status: 'Overdue', format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Active Subscribers Directory/);
  assert.match(rag.document, /Saraswati Reading Room/);
});

test('active-subscribers bulk whatsapp filters missing phone & overdue-only and enforces authz', async () => {
  const { bulkWhatsappService, stubs, superadminActor } = createActiveSubscribersHarness();

  const dispatched = await bulkWhatsappService.execute(superadminActor, {
    subscriberIds: ['sub-act-01', 'sub-act-03', 'sub-act-04', 'sub-act-07'],
    templateKey: 'OVERDUE_REMINDER_V1',
    message: 'Your library subscription payment is overdue.',
    includeOverdueOnly: true,
  });

  assert.equal(dispatched.dispatchedCount, 2);
  assert.equal(dispatched.skippedCount, 2);
  assert.deepEqual(dispatched.eligibleIds, ['sub-act-03', 'sub-act-07']);
  assert.equal(stubs.dispatchedBatches.length, 1);

  await assert.rejects(
    () =>
      bulkWhatsappService.execute(
        { ...superadminActor, permissions: [] },
        {
          subscriberIds: ['sub-act-03'],
          templateKey: 'OVERDUE_REMINDER_V1',
          message: 'Reminder',
        },
      ),
    /PERMISSION_DENIED/,
  );
});

test('active-subscribers fails closed without DataSource and without configured WhatsApp port', async () => {
  const { superadminActor } = createActiveSubscribersHarness();
  const unseededRepo = new SuperadminSubscriptionsActiveSubscribersReadRepository();
  await assert.rejects(
    () => unseededRepo.list({ page: 1, limit: 10 }),
    /DATASOURCE_UNAVAILABLE/,
  );

  const seededRepo = new SuperadminSubscriptionsActiveSubscribersReadRepository();
  seededRepo.seed([]);
  const serviceWithoutPort = new SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService(
    new SuperadminSubscriptionsActiveSubscribersAuthorizationService(),
    seededRepo,
  );
  await assert.rejects(
    () =>
      serviceWithoutPort.execute(superadminActor, {
        subscriberIds: ['sub-act-03'],
        templateKey: 'OVERDUE_REMINDER_V1',
        message: 'Reminder',
      }),
    /WHATSAPP_PORT_UNAVAILABLE/,
  );
});
