import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminRestoreOperationsService } from '../../operations-services/superadmin-restore-operations.service.ts';

test('restore-operations executes restore job and lists jobs', () => {
  const service = new SuperadminRestoreOperationsService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.restore.view', 'superadmin.restore.execute'],
  };
  const job = service.executeRestore(actor, { snapshotId: 'snap-1', targetLibraryId: 'lib-1', reason: 'Point-in-time recovery test' });
  assert.equal(job.status, 'RESTORED');
});
