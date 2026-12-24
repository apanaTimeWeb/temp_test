// RESPONSIBILITY: Behavioral unit tests for data-resilience-posture: honest empty metrics, real pg_stat_replication, NO_BACKUP/NOT_TESTED states, exact-100% storage buckets, RBAC, and conflict safety.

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
  bucketStorageRows,
  computeOverviewMetrics,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-helpers.js';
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

test('data-resilience-posture scenarios cover 8 states and storage buckets always sum to 100%', () => {
  assert.equal(Object.keys(dataResiliencePostureScenarios).length, 8);
  const buckets = bucketStorageRows([
    { relname: 'libraries', size_bytes: '8300' },
    { relname: 'audit_logs', size_bytes: '900' },
    { relname: 'superadmin_backup_operations_records', size_bytes: '400' },
    { relname: 'superadmin_export_management_jobs', size_bytes: '300' },
  ]);
  assert.equal(buckets.reduce((s, b) => s + b.percentage, 0), 100);
});

test('computeOverviewMetrics reports honest SINGLE_NODE, NOT_VERIFIED, null quota, and low DR score when zero backups/drills exist', () => {
  const empty = computeOverviewMetrics(
    {
      rpoMinutes: null, rtoMinutes: null, replicaCount: 0, multiRegionReplicaHealthy: false,
      databaseBytes: 24393407, databaseVersion: '18.0', backupEngineAvailable: true,
      generatedAt: '2026-12-24T08:00:00.000Z',
    },
    { schedules_cnt: 0, completed_snapshots_cnt: 0, queued_snapshots_cnt: 2, failed_cnt: 0, last_backup_at: null },
    { last_drill_at: null, passed_drills_cnt: 0, failed_drills_cnt: 0 },
  );
  assert.equal(empty.platformDrScore, 0);
  assert.equal(empty.replicationHealth, 'SINGLE_NODE');
  assert.equal(empty.tenantIsolationIntegrity, 'NOT_VERIFIED');
  assert.equal(empty.storageQuotaGb, null);
  assert.equal(empty.totalSnapshotsCount, 0);
  assert.equal(empty.queuedSnapshotsCount, 2);
  assert.equal(empty.encryptionActive, false);
});

test('data-resilience-posture service enforces RBAC, DTO validation, and download UUID guard', async () => {
  const saved: QuickBackupCommandRecord[] = [];
  const drills: RestoreDrillCommandRecord[] = [];
  const mockRepo = {
    getPostureAsync: async () => ({
      rpoMinutes: 10, rtoMinutes: 1, replicaCount: 0, multiRegionReplicaHealthy: false,
      databaseBytes: 1048576, databaseVersion: '18.0', backupEngineAvailable: true,
      generatedAt: '2026-12-24T08:00:00.000Z',
    }),
    queueQuickBackupAsync: async (entry: QuickBackupCommandRecord) => { saved.push(entry); return { ...entry, status: 'COMPLETED' as const }; },
    runRestoreDrillAsync: async (input: { drillId: string; actorId: string }) => {
      const rec: RestoreDrillCommandRecord = {
        drillId: input.drillId, snapshotId: '00000000-0000-4000-8000-000000000050',
        status: 'COMPLETED', checksumVerified: true, durationMs: 12, tablesVerified: 24,
        actorId: input.actorId, executedAt: '2026-12-24T08:01:00.000Z',
      };
      drills.push(rec);
      return rec;
    },
  } as unknown as SuperadminDataResilienceRepository;

  const service = new SuperadminDataResilienceService(mockRepo);
  const controller = new SuperadminDataResilienceController(service);

  const backup = await service.triggerQuickBackup(actor, {
    snapshotName: 'pre-release-snap', backupType: 'TENANT_DATABASE_ONLY',
    encryptionMode: 'NONE', dualRegionSync: false, reason: 'Pre-upgrade safety snapshot',
  });
  assert.equal(backup.status, 'COMPLETED');
  assert.equal(saved.length, 1);

  await assert.rejects(() => service.triggerQuickBackup(actor, { snapshotName: 'x' }), SuperadminDataResilienceValidationException);
  await assert.rejects(() => service.downloadBackup(actor, 'not-a-uuid'), SuperadminDataResilienceValidationException);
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

test('repository fails closed on uninitialized DB, returns NO_BACKUP/NOT_TESTED on zero records, blocks drill without real backup, and maps PG errors', async () => {
  const uninitRepo = new SuperadminDataResilienceRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.getPostureAsync(), SuperadminDataResilienceInternalException);

  let failNextCode: string | null = null;
  const fakeDs = {
    isInitialized: true,
    async query(sql: string) {
      if (failNextCode) {
        const e = new Error(`Simulated ${failNextCode}`) as Error & { code?: string };
        e.code = failNextCode;
        failNextCode = null;
        throw e;
      }
      if (sql.includes('pg_database_size')) return [{ bytes: '24393407', pg_version: '18.0', replica_count: 0 }];
      if (sql.includes('minutes_since_last')) return [{ minutes_since_last: null }];
      if (sql.includes('total_drills')) return [{ total_drills: 0, passed_drills: 0, last_drill_at: null }];
      if (sql.includes('latest_schedule_at')) return [{ latest_schedule_at: null, completed_backups: 0 }];
      if (sql.includes('storage_location')) return [];
      return [];
    },
    async transaction<T>(fn: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<T>): Promise<T> {
      return fn({ query: (sql) => fakeDs.query(sql) });
    },
  };

  const repo = new SuperadminDataResilienceRepository(fakeDs as unknown as DataSource);
  const rpoRto = await repo.getRpoRtoStatusAsync();
  assert.equal(rpoRto.rpoStatus, 'NO_BACKUP');
  assert.equal(rpoRto.currentRpoMinutes, null);
  assert.equal(rpoRto.rtoStatus, 'NOT_TESTED');
  assert.equal(rpoRto.testedRtoMinutes, null);
  assert.equal(rpoRto.lastDrillPassRate, null);

  await assert.rejects(
    () => repo.runRestoreDrillAsync({ drillId: '00000000-0000-4000-8000-000000000099', actorId: actor.actorId, actorRole: 'SUPERADMIN' }),
    SuperadminDataResilienceConflictException,
  );

  failNextCode = '23505';
  await assert.rejects(() => repo.getPostureAsync(), SuperadminDataResilienceConflictException);
  failNextCode = '22P02';
  await assert.rejects(() => repo.getPostureAsync(), SuperadminDataResilienceValidationException);

  const doc = SuperadminDataResiliencePostureRagMapper.toRagDocument([{ platformDrScore: 0 }]);
  assert.equal(doc.format, 'rag');
  assert.equal(doc.total, 1);
});
