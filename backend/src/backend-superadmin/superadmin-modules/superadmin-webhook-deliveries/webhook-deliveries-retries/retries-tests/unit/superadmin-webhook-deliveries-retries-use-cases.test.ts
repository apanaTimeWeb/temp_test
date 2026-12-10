// RESPONSIBILITY: Superadmin module artifact for superadmin-webhook-deliveries-retries-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-services/superadmin-webhook-deliveries-retries.service.js';

test('webhook-deliveries-retries increments attemptCount on retry', async () => {
  const service = new SuperadminWebhookDeliveriesRetriesService();
  service.seed([
    {
      id: 'del-1',
      endpointId: 'ep-1',
      eventType: 'INVOICE.PAID',
      status: 'FAILED',
      attemptCount: 1,
      lastAttemptAt: '2026-06-01T00:00:00.000Z',
    },
  ]);
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.webhook_deliveries.view', 'superadmin.webhook_deliveries.retry'],
  };
  const retried = await service.retry(actor, 'del-1');
  assert.equal(retried.status, 'RETRYING');
  assert.equal(retried.attemptCount, 2);
});
