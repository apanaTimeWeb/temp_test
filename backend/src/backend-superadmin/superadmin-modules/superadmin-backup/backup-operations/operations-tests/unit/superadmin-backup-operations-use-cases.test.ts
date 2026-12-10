// RESPONSIBILITY: Superadmin module artifact for superadmin-backup-operations-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-services/superadmin-backup-operations.service.js';

test('backup-operations triggers and lists backups', () => {
  const service = new SuperadminBackupOperationsService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.backup.view', 'superadmin.backup.trigger'],
  };
  const b = service.trigger(actor, { scope: 'PLATFORM_FULL' });
  assert.equal(b.status, 'COMPLETED');
  assert.equal(service.list(actor).total, 1);
});
