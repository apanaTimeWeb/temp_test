// RESPONSIBILITY: Behavioral unit tests for superadmin-features-tenant-overrides.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-mappers/superadmin-features-tenant-overrides-rag.mapper.js';
import { SuperadminFeaturesTenantOverridesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: Object.values(SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS),
};

test('features-tenant-overrides saves, lists, and deletes overrides with authz', async () => {
  const repo = new SuperadminFeaturesTenantOverridesSearchRepository();
  repo.seed([]);
  const service = new SuperadminFeaturesTenantOverridesQueryService(repo);

  const saved = await service.save(fullActor, {
    tenantId: 'lib-1',
    tenantName: 'Takshila Central Library',
    moduleId: 'mod-biometric',
    moduleName: 'Biometric Attendance Sync',
    overrideStatus: 'Force_Enabled',
    reason: 'Pilot enterprise hardware trial',
  });
  assert.equal(saved.overrideStatus, 'Force_Enabled');

  const listed = await service.list(fullActor, 'lib-1');
  assert.equal(listed.total, 1);

  const rag = SuperadminFeaturesTenantOverridesRagMapper.toRagDocument(
    listed.items as unknown as readonly Record<string, unknown>[],
  );
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 1);

  const deleted = await service.remove(fullActor, saved.id);
  assert.equal(deleted.deleted, true);
  assert.equal((await service.list(fullActor, 'lib-1')).total, 0);
});

test('features-tenant-overrides fails closed when DataSource is uninitialized and validates ids', async () => {
  const unseededRepo = new SuperadminFeaturesTenantOverridesSearchRepository(undefined);
  await assert.rejects(() => unseededRepo.listAsync(), /not initialized/i);

  const seededRepo = new SuperadminFeaturesTenantOverridesSearchRepository();
  seededRepo.seed([]);
  const service = new SuperadminFeaturesTenantOverridesQueryService(seededRepo);

  await assert.rejects(() => service.list(fullActor, '   '), /non-empty/i);
  await assert.rejects(() => service.remove(fullActor, '   '), /non-empty/i);
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});
