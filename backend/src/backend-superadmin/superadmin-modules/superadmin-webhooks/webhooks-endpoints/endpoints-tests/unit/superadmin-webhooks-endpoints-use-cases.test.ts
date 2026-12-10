// RESPONSIBILITY: Superadmin module artifact for superadmin-webhooks-endpoints-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-services/superadmin-webhooks-endpoints.service.js';

test('webhooks-endpoints registers and lists endpoints', async () => {
  const service = new SuperadminWebhooksEndpointsService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.webhooks.endpoints.view', 'superadmin.webhooks.endpoints.manage'],
  };
  const ep = await service.register(actor, {
    libraryId: 'lib-1',
    url: 'https://hooks.takshila.org/events',
    events: ['INVOICE.PAID'],
    enabled: true,
  });
  assert.equal(ep.enabled, true);
  assert.equal((await service.list(actor)).total, 1);
});
