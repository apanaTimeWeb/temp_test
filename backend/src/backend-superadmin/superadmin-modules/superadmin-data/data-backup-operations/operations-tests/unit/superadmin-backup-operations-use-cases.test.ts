// RESPONSIBILITY: Behavioral unit tests for backup-operations service, fail-closed repository, schedule lifecycle, and RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminBackupOperationsInternalException,
  SuperadminBackupOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-exceptions/superadmin-backup-operations-exceptions.js';
import { SuperadminBackupOperationsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-mappers/superadmin-backup-operations-rag.mapper.js';
import {
  type BackupOperationRecord,
  SuperadminBackupOperationsStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store.repository.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-services/superadmin-backup-operations.service.js';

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
  } as unknown as SuperadminBackupOperationsStoreRepository;
}

test('backup-operations triggers QUEUED backups, manages schedules, and enforces validation & RBAC', async () => {
  const service = new SuperadminBackupOperationsService(createInMemoryBackupRepoDouble());
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.backup.view', 'superadmin.backup.trigger'],
  };

  const backup = await service.trigger(actor, {
    scope: 'FULL_PLATFORM',
    snapshotLabel: 'release-precheck',
    dualCloudSync: true,
    includeAuditLogs: true,
    reason: 'Pre-deployment full backup snapshot',
  });
  assert.equal(backup.status, 'QUEUED');
  assert.equal(backup.snapshotLabel, 'release-precheck');
  assert.equal((await service.list(actor)).total, 1);

  await assert.rejects(
    () => service.trigger(actor, { scope: 'TENANT_SNAPSHOT' }),
    SuperadminBackupOperationsValidationException,
  );

  const schedule = await service.createSchedule(actor, {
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

  const updated = await service.updateSchedule(actor, schedule.id, { name: 'Hourly Backup', retentionDays: 60 });
  assert.equal(updated.name, 'Hourly Backup');
  assert.equal(updated.retentionDays, 60);

  const toggled = await service.toggleSchedule(actor, schedule.id);
  assert.equal(toggled.enabled, false);
  assert.equal(toggled.status, 'PAUSED');

  assert.equal((await service.listSchedules(actor)).total, 1);

  await assert.rejects(
    () => service.list({ actorId: 'viewer-1', roleId: 'VIEWER', permissions: [] }),
    (err: unknown) => err instanceof Error && err.message.includes('BACKUP.OPERATIONS.FORBIDDEN'),
  );
});

test('backup-operations store repository queries parameterized SQL and fails closed when DataSource unavailable', async () => {
  const uninitRepo = new SuperadminBackupOperationsStoreRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.listAsync(), SuperadminBackupOperationsInternalException);

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const repo = new SuperadminBackupOperationsStoreRepository({
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      return [];
    },
  } as unknown as DataSource);

  const rows = await repo.listAsync({ kind: 'SCHEDULE', scope: 'PLATFORM_FULL' });
  assert.deepEqual(rows, []);
  assert.match(captured[0].sql, /deleted_at IS NULL/);
  assert.match(captured[0].sql, /payload->>'kind' = \$1/);
  assert.match(captured[0].sql, /payload->>'scope' = \$2/);
});

test('backup-operations RAG mapper formats compact markdown', () => {
  const md = SuperadminBackupOperationsRagMapper.toRagDocument({
    total: 1,
    items: [
      {
        id: '550e8400-e29b-41d4-a716-446655440000',
        scope: 'PLATFORM_FULL',
        status: 'QUEUED',
        createdAt: '2026-12-13T10:00:00.000Z',
      },
    ],
  });
  assert.match(md, /^# Superadmin Backup Operations/);
  assert.match(md, /PLATFORM_FULL/);
});
