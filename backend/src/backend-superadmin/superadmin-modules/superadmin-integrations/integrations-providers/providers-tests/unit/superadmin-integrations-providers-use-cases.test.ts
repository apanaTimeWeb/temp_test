// RESPONSIBILITY: Superadmin module artifact for superadmin-integrations-providers-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-services/superadmin-integrations-providers.service.js';

test('integrations-providers configures and lists providers with authz', async () => {
  const service = new SuperadminIntegrationsProvidersService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.integrations.providers.view', 'superadmin.integrations.providers.manage'],
  };
  const res = await service.configure(actor, {
    providerKey: 'RAZORPAY',
    enabled: true,
    environment: 'PRODUCTION',
  });
  assert.equal(res.enabled, true);
  assert.equal((await service.list(actor)).total, 1);
});
