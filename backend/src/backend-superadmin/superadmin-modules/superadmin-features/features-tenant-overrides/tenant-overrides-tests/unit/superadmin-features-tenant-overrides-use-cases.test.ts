// RESPONSIBILITY: Superadmin module artifact for superadmin-features-tenant-overrides-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';

test('features-tenant-overrides saves, lists, and deletes overrides with authz', async () => {
  const repo = new SuperadminFeaturesTenantOverridesSearchRepository();
  const service = new SuperadminFeaturesTenantOverridesQueryService(repo);
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS),
  };

  const saved = await service.save(actor, {
    tenantId: 'lib-1',
    tenantName: 'Takshila Central Library',
    moduleId: 'mod-biometric',
    moduleName: 'Biometric Attendance Sync',
    overrideStatus: 'Force_Enabled',
    reason: 'Pilot enterprise hardware trial',
  });
  assert.equal(saved.overrideStatus, 'Force_Enabled');

  const listed = await service.list(actor, 'lib-1');
  assert.equal(listed.total, 1);

  const deleted = await service.remove(actor, saved.id);
  assert.equal(deleted.deleted, true);
  assert.equal((await service.list(actor, 'lib-1')).total, 0);
});
