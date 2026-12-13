// RESPONSIBILITY: Behavioral unit tests for superadmin-integration-entitlements-plan-access.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminIntegrationEntitlementsPlanAccessRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-mappers/superadmin-integration-entitlements-plan-access-rag.mapper.js';
import { SuperadminIntegrationEntitlementsPlanAccessReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.js';
import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.integration_entitlements.view', 'superadmin.integration_entitlements.manage'],
};

test('integration-entitlements-plan-access upserts, filters, and lists plan entitlements', async () => {
  const repo = new SuperadminIntegrationEntitlementsPlanAccessReadRepository();
  repo.seed([]);
  const service = new SuperadminIntegrationEntitlementsPlanAccessService(repo);

  const res = await service.upsert(fullActor, {
    planCode: 'ENTERPRISE',
    providerKey: 'STRIPE',
    allowed: true,
  });
  assert.equal(res.allowed, true);
  assert.equal((await service.list(fullActor)).total, 1);
  assert.equal((await service.list(fullActor, { planCode: 'STARTER' })).total, 0);

  const rag = SuperadminIntegrationEntitlementsPlanAccessRagMapper.toRagDocument([res]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});

test('integration-entitlements-plan-access fails closed when DataSource is uninitialized and enforces RBAC', async () => {
  const unseededRepo = new SuperadminIntegrationEntitlementsPlanAccessReadRepository(undefined);
  await assert.rejects(() => unseededRepo.findAllAsync(), /not initialized/i);

  const seededRepo = new SuperadminIntegrationEntitlementsPlanAccessReadRepository();
  seededRepo.seed([]);
  const service = new SuperadminIntegrationEntitlementsPlanAccessService(seededRepo);

  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
  await assert.rejects(
    () => service.upsert(fullActor, { planCode: 'INVALID', providerKey: 'STRIPE', allowed: true }),
    /VALIDATION_FAILED|Invalid/,
  );
});
