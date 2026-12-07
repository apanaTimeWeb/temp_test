import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminWebhooksEndpointsService } from '../../endpoints-services/superadmin-webhooks-endpoints.service.ts';

test('webhooks-endpoints registers and lists endpoints', () => {
  const service = new SuperadminWebhooksEndpointsService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.webhooks.endpoints.view', 'superadmin.webhooks.endpoints.manage'],
  };
  const ep = service.register(actor, {
    libraryId: 'lib-1',
    url: 'https://hooks.takshila.org/events',
    events: ['INVOICE.PAID'],
    enabled: true,
  });
  assert.equal(ep.enabled, true);
  assert.equal(service.list(actor).total, 1);
});
