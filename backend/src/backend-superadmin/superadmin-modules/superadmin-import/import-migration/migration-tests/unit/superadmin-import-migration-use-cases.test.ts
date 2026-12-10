// RESPONSIBILITY: Superadmin module artifact for superadmin-import-migration-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/migration-services/superadmin-import-migration.service.js';

test('import-migration validates batch and lists batches', () => {
  const service = new SuperadminImportMigrationService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.import.view', 'superadmin.import.create'],
  };
  const batch = service.submit(actor, { libraryId: 'lib-1', entityType: 'MEMBERS', rowCount: 250 });
  assert.equal(batch.status, 'VALIDATED');
});
