// RESPONSIBILITY: Behavioral unit tests for data-resilience-posture scenarios, service RBAC/quick-backup/restore-drill, fail-closed repository, and RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminDataResiliencePostureRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/data-resilience-posture-mappers/superadmin-data-resilience-posture-rag.mapper.js';
import { SuperadminDataResilienceController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-controllers/superadmin-data-resilience.controller.js';
import {
  SuperadminDataResilienceConflictException,
  SuperadminDataResilienceInternalException,
  SuperadminDataResilienceValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import {
  type QuickBackupCommandRecord,
  type RestoreDrillCommandRecord,
  SuperadminDataResilienceRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience.repository.js';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-services/superadmin-data-resilience.service.js';
import { dataResiliencePostureScenarios } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-tests/fixtures/superadmin-data-resilience-posture-mock-scenarios.js';

const actor = {
  actorId: '00000000-0000-4000-8000-000000000001',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.data_resilience.view', 'superadmin.data_resilience.manage'],
};

test('data-resilience-posture scenarios cover 8 states', () => {
  assert.equal(Object.keys(dataResiliencePostureScenarios).length, 8);
});

test('data-resilience-posture service queries posture, persists QUEUED quick-backup, rejects bad DTO/?format=, and enforces RBAC', async () => {
  const saved: QuickBackupCommandRecord[] = [];
  const drills: RestoreDrillCommandRecord[] = [];
  const mockRepo = {
    getPostureAsync: async () => ({
      rpoMinutes: 10, rtoMinutes: 60, multiRegionReplicaHealthy: true,
      databaseBytes: 1048576, generatedAt: '2026-12-13T10:00:00.000Z',
    }),
    queueQuickBackupAsync: async (entry: QuickBackupCommandRecord) => { saved.push(entry); return entry; },
    runRestoreDrillAsync: async (input: { drillId: string; actorId: string }) => {
      const rec: RestoreDrillCommandRecord = {
        drillId: input.drillId, snapshotId: '00000000-0000-4000-8000-000000000050',
        status: 'COMPLETED', checksumVerified: true, durationMs: 12, tablesVerified: 24,
        actorId: input.actorId, executedAt: '2026-12-13T10:01:00.000Z',
      };
      drills.push(rec);
      return rec;
    },
  } as unknown as SuperadminDataResilienceRepository;

  const service = new SuperadminDataResilienceService(mockRepo);
  const controller = new SuperadminDataResilienceController(service);

  const posture = await service.getPosture(actor);
  assert.equal(posture.rpoMinutes, 10);
  assert.equal(posture.databaseBytes, 1048576);

  const backup = await service.triggerQuickBackup(actor, {
    snapshotName: 'pre-release-snap', backupType: 'TENANT_DATABASE_ONLY',
    encryptionMode: 'AES_256_GCM', dualRegionSync: false, reason: 'Pre-upgrade safety snapshot',
  });
  assert.equal(backup.status, 'QUEUED');
  assert.equal(backup.snapshotName, 'pre-release-snap');
  assert.equal(saved.length, 1);

  await assert.rejects(() => service.triggerQuickBackup(actor, { snapshotName: 'x' }), SuperadminDataResilienceValidationException);
  await assert.rejects(
    () => controller.getPosture({ user: { sub: actor.actorId, role: 'SUPERADMIN', permissions: actor.permissions } }, 'xml'),
    SuperadminDataResilienceValidationException,
  );

  const drill = await service.runRestoreDrill(actor);
  assert.equal(drill.status, 'COMPLETED');
  assert.equal(drills.length, 1);

  await assert.rejects(
    () => service.triggerQuickBackup({ actorId: 'sa-2', roleId: 'VIEWER', permissions: ['superadmin.data_resilience.view'] }),
    (err: unknown) => err instanceof Error && err.message.includes('DATA_RESILIENCE.FORBIDDEN'),
  );
});

test('data-resilience-posture repository fails closed, prevents soft-delete resurrection, emits canonical events, and avoids fake zero-backup compliance', async () => {
  const uninitRepo = new SuperadminDataResilienceRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.getPostureAsync(), SuperadminDataResilienceInternalException);

  const queries: string[] = [];
  const events: string[] = [];
  let failNextCode: string | null = null;
  let quickBackupReturnsEmpty = false;

  const fakeDs = {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      queries.push(sql);
      if (failNextCode) {
        const e = new Error(`Simulated ${failNextCode}`) as Error & { code?: string };
        e.code = failNextCode;
        failNextCode = null;
        throw e;
      }
      if (sql.includes('INSERT INTO public.outbox_events')) { events.push(String(params[2])); return []; }
      if (sql.includes('INSERT INTO public.audit_logs')) {
        assert.ok(sql.includes('$6::text'), 'audit_logs.resource_id must cast $6::text');
        return [];
      }
      if (sql.includes('INSERT INTO public.superadmin_backup_operations_records')) {
        return quickBackupReturnsEmpty ? [] : [{ id: params[0], snapshot_id: params[2], scope: params[4], status: 'QUEUED', actor_id: params[10], created_at: '2026-12-13T10:00:00.000Z' }];
      }
      if (sql.includes('pg_database_size')) return [{ bytes: '1073741824' }];
      if (sql.includes('minutes_since_last')) return [{ minutes_since_last: null }];
      if (sql.includes('pg_total_relation_size')) {
        return [
          { relname: 'libraries', size_bytes: '600000000' },
          { relname: 'audit_logs', size_bytes: '200000000' },
          { relname: 'superadmin_backup_operations_records', size_bytes: '200000000' },
        ];
      }
      if (sql.includes('to_regclass')) return [{ export_tbl: null, import_tbl: null, archive_tbl: null }];
      if (sql.includes('pg_stat_user_tables')) return [{ tables_cnt: 42, libraries_cnt: 3 }];
      if (sql.includes('total_drills')) return [{ total_drills: 0, passed_drills: 0, last_drill_at: null }];
      if (sql.includes('latest_schedule_at')) return [{ latest_schedule_at: null, latest_backup_at: null }];
      return [];
    },
    async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<T>): Promise<T> {
      return fn({ query: (sql, params) => fakeDs.query(sql, params) });
    },
  };

  const repo = new SuperadminDataResilienceRepository(fakeDs as unknown as DataSource);
  const rpoRto = await repo.getRpoRtoStatusAsync();
  assert.equal(rpoRto.rpoStatus, 'BREACHED');
  assert.equal(rpoRto.lastDrillPassRate, 0);

  const overview = await repo.getOverviewMetricsAsync();
  assert.equal(overview.replicationHealth, 'DEGRADED');

  const storage = await repo.getStorageBreakdownAsync();
  assert.equal(storage.length, 4);
  assert.equal(storage[0]?.variant, 'primary');

  quickBackupReturnsEmpty = true;
  await assert.rejects(
    () => repo.queueQuickBackupAsync({
      id: '00000000-0000-4000-8000-000000000077', snapshotId: '00000000-0000-4000-8000-000000000077',
      scope: 'PLATFORM_FULL', status: 'QUEUED', actorId: actor.actorId, createdAt: '2026-12-13T10:00:00.000Z',
    }),
    SuperadminDataResilienceConflictException,
  );
  quickBackupReturnsEmpty = false;

  await repo.queueQuickBackupAsync({
    id: '00000000-0000-4000-8000-000000000078', snapshotId: '00000000-0000-4000-8000-000000000078',
    scope: 'PLATFORM_FULL', status: 'QUEUED', actorId: actor.actorId, createdAt: '2026-12-13T10:00:00.000Z',
  });
  await repo.runRestoreDrillAsync({ drillId: '00000000-0000-4000-8000-000000000099', actorId: actor.actorId, actorRole: 'SUPERADMIN' });
  assert.deepEqual(events, ['DATA_OVERVIEW.QUICK_BACKUP.QUEUED', 'DATA_OVERVIEW.RESTORE_DRILL.EXECUTED']);
  assert.ok(queries.some((q) => q.includes('WHERE public.superadmin_backup_operations_records.deleted_at IS NULL')));
  assert.ok(!queries.some((q) => q.includes('deleted_at = NULL')));

  failNextCode = '23505';
  await assert.rejects(() => repo.getPostureAsync(), SuperadminDataResilienceConflictException);
  failNextCode = '22P02';
  await assert.rejects(() => repo.getPostureAsync(), SuperadminDataResilienceValidationException);

  const doc = SuperadminDataResiliencePostureRagMapper.toRagDocument([overview as unknown as Record<string, unknown>]);
  assert.equal(doc.format, 'rag');
  assert.equal(doc.total, 1);
});
