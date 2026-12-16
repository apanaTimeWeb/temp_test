// RESPONSIBILITY: Behavioral unit tests for superadmin-restore-operations.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminRestoreOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-store.repository.js';
import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-services/superadmin-restore-operations.service.js';

const SUPERADMIN_ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000001',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.restore.view', 'superadmin.restore.execute'],
} as const;

const SNAPSHOT_ID = '11111111-1111-4111-8111-111111111111';
const BACKUP_ONLY_SNAPSHOT_ID = '44444444-4444-4444-8444-444444444444';
const LIBRARY_ID = '22222222-2222-4222-8222-222222222222';

function createFakeDataSource() {
  const jobs: Record<string, unknown>[] = [];
  const backupSnapshots = new Map<string, { id: string; payload: Record<string, unknown>; updated_at: string }>([
    [
      BACKUP_ONLY_SNAPSHOT_ID,
      {
        id: BACKUP_ONLY_SNAPSHOT_ID,
        payload: { scope: 'FULL_PLATFORM', status: 'COMPLETED', verificationStatus: 'UNTESTED', sizeBytes: 4096 },
        updated_at: '2026-12-13T10:00:00.000Z',
      },
    ],
  ]);
  const auditLogs: Record<string, unknown>[] = [];
  const outboxEvents: Record<string, unknown>[] = [];

  async function query(sql: string, params: unknown[] = []) {
    if (sql.includes('INSERT INTO public.superadmin_restore_operations_records')) {
      const row = {
        id: params[0],
        snapshot_id: params[1],
        target_library_id: params[2],
        operation_type: params[3],
        status: params[4],
        reason: params[5],
        actor_id: params[6],
        checksum_verified: params[7],
        created_at: params[8],
      };
      jobs.unshift(row);
      return [row];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ id: params[0], operation: params[3], resourceId: params[4] });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outboxEvents.push({ id: params[0], eventType: params[2], aggregateId: params[3] });
      return [];
    }
    if (sql.includes('UPDATE public.superadmin_restore_operations_records')) {
      const targetSnapshot = String(params[0]);
      const matched = jobs.filter((j) => j.snapshot_id === targetSnapshot);
      for (const j of matched) {
        j.checksum_verified = true;
      }
      return matched;
    }
    if (sql.includes('UPDATE public.superadmin_backup_operations_records')) {
      const targetSnapshot = String(params[0]);
      const found = backupSnapshots.get(targetSnapshot);
      if (!found) return [];
      found.payload = { ...found.payload, verificationStatus: 'VERIFIED' };
      return [{ id: found.id }];
    }
    if (sql.includes('FROM public.superadmin_restore_operations_records') && sql.includes('ORDER BY created_at DESC')) {
      if (params.length === 1 && (params[0] === 'RESTORE' || params[0] === 'SANDBOX_DRILL')) {
        return jobs.filter((j) => j.operation_type === params[0]);
      }
      return jobs;
    }
    if (sql.includes('FROM public.superadmin_backup_operations_records b')) {
      return Array.from(backupSnapshots.values()).map((b) => ({
        ...b,
        library_name: 'Central Library',
        restore_checksum_verified: false,
        last_drill_at: null,
      }));
    }
    return [];
  }

  return {
    isInitialized: true,
    auditLogs,
    outboxEvents,
    query,
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> {
      return fn({ query });
    },
  };
}

test('restore-operations executes restore job, sandbox drill, lists jobs by type, and logs audit/outbox', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminRestoreOperationsStoreRepository(ds as never);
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
  assert.equal(ds.auditLogs.length, 2);
  assert.equal(ds.outboxEvents.length, 2);

  const drillsOnly = await service.list(SUPERADMIN_ACTOR, 'SANDBOX_DRILL');
  assert.equal(drillsOnly.total, 1);
});

test('restore-operations verifies snapshot checksum on both restore and backup records, throwing not-found for unknown snapshot', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminRestoreOperationsStoreRepository(ds as never);
  const service = new SuperadminRestoreOperationsService(repo);

  await service.executeRestore(SUPERADMIN_ACTOR, {
    snapshotId: SNAPSHOT_ID,
    targetLibraryId: LIBRARY_ID,
    reason: 'Checksum verification test',
  });

  const verified = await service.verifySnapshotChecksum(SUPERADMIN_ACTOR, SNAPSHOT_ID);
  assert.equal(verified.verified, true);
  assert.equal(verified.snapshotId, SNAPSHOT_ID);

  const verifiedBackup = await service.verifySnapshotChecksum(SUPERADMIN_ACTOR, BACKUP_ONLY_SNAPSHOT_ID);
  assert.equal(verifiedBackup.verified, true);

  await assert.rejects(
    () => service.verifySnapshotChecksum(SUPERADMIN_ACTOR, '33333333-3333-4333-8333-333333333333'),
    /was not found/i,
  );
});

test('restore-operations fails closed when DataSource is uninitialized', async () => {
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
  const ds = createFakeDataSource();
  const repo = new SuperadminRestoreOperationsStoreRepository(ds as never);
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
