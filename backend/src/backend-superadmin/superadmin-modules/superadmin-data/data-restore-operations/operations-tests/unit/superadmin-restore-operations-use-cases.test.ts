// RESPONSIBILITY: Behavioral unit tests for superadmin-restore-operations.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminRestoreOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-store.repository.js';
import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-services/superadmin-restore-operations.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.restore.view', 'superadmin.restore.execute'],
} as const;

const SNAPSHOT_ID = '11111111-1111-4111-8111-111111111111';
const LIBRARY_ID = '22222222-2222-4222-8222-222222222222';

test('restore-operations executes restore job, sandbox drill, and lists jobs by type', async () => {
  const repo = new SuperadminRestoreOperationsStoreRepository();
  repo.seed([]);
  const service = new SuperadminRestoreOperationsService(repo);

  const restoreJob = await service.executeRestore(
    SUPERADMIN_ACTOR,
    { snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, reason: 'Point-in-time recovery test' },
    'RESTORE',
  );
  assert.equal(restoreJob.status, 'PENDING_VERIFICATION');
  assert.equal(restoreJob.operationType, 'RESTORE');
  assert.equal(restoreJob.checksumVerified, false);

  const drillJob = await service.executeRestore(
    SUPERADMIN_ACTOR,
    { snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, reason: 'Quarterly sandbox drill' },
    'SANDBOX_DRILL',
  );
  assert.equal(drillJob.operationType, 'SANDBOX_DRILL');

  const all = await service.list(SUPERADMIN_ACTOR);
  assert.equal(all.total, 2);

  const drillsOnly = await service.list(SUPERADMIN_ACTOR, 'SANDBOX_DRILL');
  assert.equal(drillsOnly.total, 1);
});

test('restore-operations verifies snapshot checksum and throws not-found for unknown snapshot', async () => {
  const repo = new SuperadminRestoreOperationsStoreRepository();
  repo.seed([]);
  const service = new SuperadminRestoreOperationsService(repo);

  await service.executeRestore(SUPERADMIN_ACTOR, {
    snapshotId: SNAPSHOT_ID,
    targetLibraryId: LIBRARY_ID,
    reason: 'Checksum verification test',
  });

  const verified = await service.verifySnapshotChecksum(SUPERADMIN_ACTOR, SNAPSHOT_ID);
  assert.equal(verified.verified, true);
  assert.equal(verified.snapshotId, SNAPSHOT_ID);

  await assert.rejects(
    () => service.verifySnapshotChecksum(SUPERADMIN_ACTOR, '33333333-3333-4333-8333-333333333333'),
    /was not found/i,
  );
});

test('restore-operations fails closed when DataSource is uninitialized and repository is unseeded', async () => {
  const repo = new SuperadminRestoreOperationsStoreRepository();
  const service = new SuperadminRestoreOperationsService(repo);

  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
  await assert.rejects(
    () =>
      service.executeRestore(SUPERADMIN_ACTOR, {
        snapshotId: SNAPSHOT_ID,
        targetLibraryId: LIBRARY_ID,
        reason: 'Should fail without DB',
      }),
    /DataSource is not initialized/i,
  );
});

test('restore-operations rejects invalid payloads and unauthorized actors', async () => {
  const repo = new SuperadminRestoreOperationsStoreRepository();
  repo.seed([]);
  const service = new SuperadminRestoreOperationsService(repo);

  await assert.rejects(
    () =>
      service.executeRestore(SUPERADMIN_ACTOR, {
        snapshotId: 'not-a-uuid',
        targetLibraryId: LIBRARY_ID,
        reason: 'Invalid uuid',
      }),
    /Invalid|uuid/i,
  );

  await assert.rejects(
    () =>
      service.list({
        actorId: 'viewer-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
