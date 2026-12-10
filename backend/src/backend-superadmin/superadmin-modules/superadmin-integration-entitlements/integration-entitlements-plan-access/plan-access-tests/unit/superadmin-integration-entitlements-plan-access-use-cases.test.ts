// RESPONSIBILITY: Superadmin module artifact for superadmin-integration-entitlements-plan-access-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

test('integration-entitlements-plan-access upserts and lists plan entitlements', async () => {
  const service = new SuperadminIntegrationEntitlementsPlanAccessService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.integration_entitlements.view', 'superadmin.integration_entitlements.manage'],
  };
  const res = await service.upsert(actor, {
    planCode: 'ENTERPRISE',
    providerKey: 'STRIPE',
    allowed: true,
  });
  assert.equal(res.allowed, true);
  assert.equal((await service.list(actor)).total, 1);
});
