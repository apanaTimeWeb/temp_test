// RESPONSIBILITY: Behavioral unit tests for backup-operations service, fail-closed repository, schedule lifecycle, soft-delete safety, and RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminBackupOperationsConflictException,
  SuperadminBackupOperationsInternalException,
  SuperadminBackupOperationsNotFoundException,
  SuperadminBackupOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-exceptions/superadmin-backup-operations-exceptions.js';
import { SuperadminBackupOperationsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-mappers/superadmin-backup-operations-rag.mapper.js';
import {
  type BackupOperationRecord,
  SuperadminBackupOperationsStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store.repository.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-services/superadmin-backup-operations.service.js';

const ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000099',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.backup.view', 'superadmin.backup.trigger'],
};

function createInMemoryBackupRepoDouble(): SuperadminBackupOperationsStoreRepository {
  const store = new Map<string, BackupOperationRecord>();
  return {
    listAsync: async (filter?: { kind?: string; scope?: string; status?: string; libraryId?: string }) =>
      Array.from(store.values()).filter(
        (r) =>
          (!filter?.kind || r.kind === filter.kind) &&
          (!filter?.scope || r.scope === filter.scope) &&
          (!filter?.status || r.status === filter.status) &&
          (!filter?.libraryId || r.libraryId === filter.libraryId),
      ),
    findByIdAsync: async (id: string) => store.get(id),
    saveAsync: async (entry: BackupOperationRecord) => {
      store.set(entry.id, entry);
      return entry;
    },
    runLocalBackupAsync: async (backupId: string) => ({
      storageLocation: `platform/backups/${backupId}.dump`,
      sizeBytes: 102400,
      sha256Checksum: 'a'.repeat(64),
      durationSeconds: 1,
      dumpEntryCount: 172,
      databaseVersion: '18.0',
    }),
    readVerifiedBackupFileAsync: async (backupId: string) => ({
      buffer: Buffer.from('PGDMP'),
      fileName: `SNP-${backupId.slice(0, 8).toUpperCase()}.dump`,
      sha256Checksum: 'a'.repeat(64),
    }),
  } as unknown as SuperadminBackupOperationsStoreRepository;
}

test('backup-operations executes local backup engine, validates cron/PATCH/kind, supports idempotent toggle, download, and RBAC', async () => {
  const service = new SuperadminBackupOperationsService(createInMemoryBackupRepoDouble());

  const backup = await service.trigger(ACTOR, {
    scope: 'FULL_PLATFORM',
    snapshotLabel: 'release-precheck',
    dualCloudSync: true,
    includeAuditLogs: true,
    reason: 'Pre-deployment full backup snapshot',
  });
  assert.equal(backup.status, 'COMPLETED');
  assert.equal(backup.verificationStatus, 'VERIFIED');
  assert.equal(backup.encryptionMode, 'NONE');
  assert.equal(backup.dualCloudSync, false);
  assert.equal(backup.sizeBytes, 102400);
  assert.equal(backup.snapshotLabel, 'release-precheck');
  assert.equal((await service.list(ACTOR)).total, 1);
  const dl = await service.downloadBackup(ACTOR, backup.id);
  assert.ok(dl.buffer.length > 0);
  await assert.rejects(() => service.downloadBackup(ACTOR, 'bad-id'), SuperadminBackupOperationsValidationException);

  await assert.rejects(() => service.trigger(ACTOR, { scope: 'TENANT_SNAPSHOT' }), SuperadminBackupOperationsValidationException);
  await assert.rejects(
    () => service.createSchedule(ACTOR, { name: 'Bad Cron', cronExpression: 'abcde', scope: 'FULL_PLATFORM' }),
    SuperadminBackupOperationsValidationException,
  );
  await assert.rejects(() => service.updateSchedule(ACTOR, backup.id, { name: 'Hijack' }), SuperadminBackupOperationsNotFoundException);
  await assert.rejects(() => service.toggleSchedule(ACTOR, backup.id), SuperadminBackupOperationsNotFoundException);

  const schedule = await service.createSchedule(ACTOR, {
    name: 'Nightly Backup',
    frequency: 'DAILY',
    cronExpression: '0 2 * * *',
    scope: 'FULL_PLATFORM',
    storageTarget: 'DUAL_REGION',
    retentionDays: 30,
    encryptionStandard: 'AES_256_GCM',
    isActive: true,
  });
  assert.equal(schedule.status, 'ACTIVE');
  assert.equal(schedule.retentionDays, 30);

  await assert.rejects(() => service.updateSchedule(ACTOR, schedule.id, {}), SuperadminBackupOperationsValidationException);

  const updated = await service.updateSchedule(ACTOR, schedule.id, { name: 'Hourly Backup', retentionDays: 60 });
  assert.equal(updated.name, 'Hourly Backup');
  assert.equal(updated.retentionDays, 60);

  const pausedOnce = await service.toggleSchedule(ACTOR, schedule.id, { isActive: false });
  assert.equal(pausedOnce.enabled, false);
  const pausedTwice = await service.toggleSchedule(ACTOR, schedule.id, { isActive: false });
  assert.equal(pausedTwice.enabled, false);
  assert.equal(pausedTwice.status, 'PAUSED');

  const flipped = await service.toggleSchedule(ACTOR, schedule.id);
  assert.equal(flipped.enabled, true);
  assert.equal(flipped.status, 'ACTIVE');
  assert.equal((await service.listSchedules(ACTOR)).total, 1);

  await assert.rejects(
    () => service.list({ actorId: 'viewer-1', roleId: 'VIEWER', permissions: [] }),
    (err: unknown) => err instanceof Error && err.message.includes('BACKUP.OPERATIONS.FORBIDDEN'),
  );
});

test('store repository uses deterministic bounded SQL, refuses soft-delete resurrection, maps PG errors, and writes text audit resource_id', async () => {
  const uninitRepo = new SuperadminBackupOperationsStoreRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.listAsync(), SuperadminBackupOperationsInternalException);

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const listRepo = new SuperadminBackupOperationsStoreRepository({
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => { captured.push({ sql, params }); return []; },
  } as unknown as DataSource);
  assert.deepEqual(await listRepo.listAsync({ kind: 'SCHEDULE', scope: 'PLATFORM_FULL' }), []);
  assert.match(captured[0].sql, /deleted_at IS NULL/);
  assert.match(captured[0].sql, /ORDER BY updated_at DESC, id DESC LIMIT 200/);

  const upsertCalls: Array<{ sql: string; params?: unknown[] }> = [];
  const deletedConflictRepo = new SuperadminBackupOperationsStoreRepository({
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => { upsertCalls.push({ sql, params }); return []; },
  } as unknown as DataSource);
  await assert.rejects(
    () => deletedConflictRepo.saveAsync({ id: 'sched-1', scope: 'FULL_PLATFORM', status: 'ACTIVE', createdAt: '2026-12-20T00:00:00.000Z' }),
    SuperadminBackupOperationsNotFoundException,
  );
  assert.ok(!upsertCalls[0].sql.includes('deleted_at = NULL'));
  assert.ok(upsertCalls[0].sql.includes('deleted_at IS NULL'));

  const conflictRepo = new SuperadminBackupOperationsStoreRepository({
    isInitialized: true,
    query: async () => { throw { code: '23505' }; },
  } as unknown as DataSource);
  await assert.rejects(
    () => conflictRepo.saveAsync({ id: 'sched-2', scope: 'FULL_PLATFORM', status: 'ACTIVE', createdAt: '2026-12-20T00:00:00.000Z' }),
    SuperadminBackupOperationsConflictException,
  );

  const auditCalls: Array<{ sql: string; params?: unknown[] }> = [];
  const okRepo = new SuperadminBackupOperationsStoreRepository({
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      auditCalls.push({ sql, params });
      return sql.includes('RETURNING')
        ? [{ id: 'op-text-1', kind: 'EXECUTION', scope: 'FULL_PLATFORM', status: 'QUEUED', created_at: '2026-12-20T00:00:00.000Z', updated_at: '2026-12-20T00:00:00.000Z' }]
        : [];
    },
  } as unknown as DataSource);
  await okRepo.saveAsync(
    { id: 'op-text-1', kind: 'EXECUTION', scope: 'FULL_PLATFORM', status: 'QUEUED', createdAt: '2026-12-20T00:00:00.000Z' },
    { actorId: ACTOR.actorId, operation: 'BACKUP.OPERATION.QUEUED', detail: 'Test backup' },
  );
  assert.equal(auditCalls[1].params?.[5], 'op-text-1');
  assert.ok(auditCalls[1].sql.includes('$6::text'));
});

test('backup-operations RAG mapper formats compact markdown', () => {
  const md = SuperadminBackupOperationsRagMapper.toRagDocument({
    total: 1,
    items: [{ id: '550e8400-e29b-41d4-a716-446655440000', scope: 'PLATFORM_FULL', status: 'QUEUED', createdAt: '2026-12-13T10:00:00.000Z' }],
  });
  assert.match(md, /^# Superadmin Backup Operations/);
  assert.match(md, /PLATFORM_FULL/);
});
