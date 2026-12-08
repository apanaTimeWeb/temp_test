import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';

test('integrations-providers configures and lists providers with authz', () => {
  const service = new SuperadminIntegrationsProvidersService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.integrations.providers.view', 'superadmin.integrations.providers.manage'],
  };
  const res = service.configure(actor, {
    providerKey: 'RAZORPAY',
    enabled: true,
    environment: 'PRODUCTION',
  });
  assert.equal(res.enabled, true);
  assert.equal(service.list(actor).total, 1);
});
