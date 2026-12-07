import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminBackupOperationsService } from '../../operations-services/superadmin-backup-operations.service.ts';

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
