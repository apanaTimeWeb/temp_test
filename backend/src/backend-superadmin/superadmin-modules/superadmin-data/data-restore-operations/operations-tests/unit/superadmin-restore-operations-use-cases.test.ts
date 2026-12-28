// RESPONSIBILITY: Behavioral unit tests for superadmin-restore-operations.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminRestoreOperationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-controllers/superadmin-restore-operations-query.controller.js';
import {
  SuperadminRestoreOperationsConflictException,
  SuperadminRestoreOperationsNotFoundException,
  SuperadminRestoreOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import { SuperadminRestoreOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-store.repository.js';
import {
  formatRestoreZodIssues,
  sanitizeVerifyError,
  unwrapReturningRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-helpers.js';
import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-services/superadmin-restore-operations.service.js';

const SUPERADMIN_ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000001',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.restore.view', 'superadmin.restore.execute'],
} as const;

const SNAPSHOT_ID = '11111111-1111-4111-8111-111111111111';
const BACKUP_ONLY_SNAPSHOT_ID = '44444444-4444-4444-8444-444444444444';
const LIBRARY_ID = '22222222-2222-4222-8222-222222222222';
const MISSING_LIBRARY_ID = '99999999-9999-4999-8999-999999999999';

function createFakeDataSource() {
  const jobs: Record<string, unknown>[] = [];
  const backupSnapshots = new Map<string, Record<string, unknown>>([
    [BACKUP_ONLY_SNAPSHOT_ID, { id: BACKUP_ONLY_SNAPSHOT_ID, scope: 'FULL_PLATFORM', status: 'COMPLETED', verification_status: 'UNTESTED', size_bytes: 4096, updated_at: '2026-12-13T10:00:00.000Z' }],
  ]);
  const auditLogs: Record<string, unknown>[] = [];
  const outboxEvents: Record<string, unknown>[] = [];
  const queries: string[] = [];
  let nextError: (Error & { code?: string }) | null = null;

  async function query(sql: string, params: unknown[] = []) {
    queries.push(sql);
    if (nextError) { const e = nextError; nextError = null; throw e; }
    if (sql.includes('INSERT INTO public.superadmin_restore_operations_records')) {
      const row = { id: params[0], snapshot_id: params[1], target_library_id: params[2], operation_type: params[3], status: params[4], reason: params[5], actor_id: params[6], checksum_verified: params[7], created_at: params[8] };
      jobs.unshift(row);
      return [row];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ id: params[0], operation: params[3], resourceId: params[5], hasTextCast: sql.includes('$6::text') });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outboxEvents.push({ id: params[0], eventType: params[2], aggregateId: params[3] });
      return [];
    }
    if (sql.includes('UPDATE public.superadmin_restore_operations_records')) {
      const matched = jobs.filter((j) => j.snapshot_id === String(params[0]));
      for (const j of matched) j.checksum_verified = true;
      return matched;
    }
    if (sql.includes('UPDATE public.superadmin_backup_operations_records')) {
      const found = backupSnapshots.get(String(params[0]));
      if (!found) return [];
      found.verification_status = String(params[1] ?? 'VERIFIED');
      return [{ id: found.id }];
    }
    if (sql.includes('SELECT id, storage_location, sha256_checksum, status')) {
      const id = String(params[0]);
      if (id === SNAPSHOT_ID || id === BACKUP_ONLY_SNAPSHOT_ID) {
        return [{ id, storage_location: `platform/backups/${id}.dump`, sha256_checksum: 'a'.repeat(64), status: 'COMPLETED' }];
      }
      return [];
    }
    if (sql.includes('FROM public.libraries WHERE id = $1::uuid')) {
      return params[0] === LIBRARY_ID ? [{ id: LIBRARY_ID }] : [];
    }
    if (sql.includes('SELECT status, checksum_verified, created_at FROM public.superadmin_restore_operations_records')) {
      return jobs.filter((j) => j.operation_type === 'SANDBOX_DRILL');
    }
    if (sql.includes('SELECT COUNT(*)::int AS total_snapshots')) {
      return [{ total_snapshots: backupSnapshots.size, verified_snapshots: 0 }];
    }
    if (sql.includes('FROM public.superadmin_restore_operations_records') && sql.includes('ORDER BY created_at DESC, id DESC')) {
      if (params.length === 1 && (params[0] === 'RESTORE' || params[0] === 'SANDBOX_DRILL')) return jobs.filter((j) => j.operation_type === params[0]);
      return jobs;
    }
    if (sql.includes('FROM public.superadmin_backup_operations_records b')) {
      return Array.from(backupSnapshots.values()).map((b) => ({ ...b, library_name: 'Central Library', restore_checksum_verified: false, last_drill_at: null }));
    }
    return [];
  }

  return {
    isInitialized: true,
    auditLogs,
    outboxEvents,
    queries,
    failNext(code: string) {
      const e = new Error(`Simulated ${code}`) as Error & { code?: string };
      e.code = code;
      nextError = e;
    },
    query,
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> { return fn({ query }); },
  };
}

test('restore-operations executes restore/drill with canonical events, $6::text audit cast, and deterministic tie-breakers', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminRestoreOperationsStoreRepository(ds as never);
  repo.verifyDumpFileAsync = async () => ({
    checksumMatch: true, actualSha256: 'a'.repeat(64), sizeBytes: 4096, entryCount: 1911, tableEntries: 172, durationSeconds: 2,
  });
  const service = new SuperadminRestoreOperationsService(repo);

  const restoreJob = await service.executeRestore(SUPERADMIN_ACTOR, { snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, confirmationText: 'CONFIRM-RESTORE', reason: 'Point-in-time recovery test' }, 'RESTORE');
  assert.equal(restoreJob.status, 'VERIFIED_READY');
  assert.equal(restoreJob.checksumVerified, true);
  assert.equal(restoreJob.operationType, 'RESTORE');
  assert.equal(ds.auditLogs[0]?.hasTextCast, true);
  assert.equal(ds.outboxEvents[0]?.eventType, 'RESTORE.OPERATION.REQUESTED');

  const drillJob = await service.executeRestore(SUPERADMIN_ACTOR, { snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, confirmationText: 'CONFIRM-RESTORE', reason: 'Quarterly sandbox drill' }, 'SANDBOX_DRILL');
  assert.equal(drillJob.status, 'VERIFIED_READY');
  assert.equal(drillJob.sandboxIsolationVerified, false);
  assert.equal(drillJob.operationType, 'SANDBOX_DRILL');
  assert.equal(ds.outboxEvents[1]?.eventType, 'RESTORE.SANDBOX_DRILL.TRIGGERED');

  const all = await service.list(SUPERADMIN_ACTOR);
  assert.equal(all.total, 2);
  assert.equal((await service.list(SUPERADMIN_ACTOR, 'SANDBOX_DRILL')).total, 1);

  await service.listSnapshots(SUPERADMIN_ACTOR, { tenantId: LIBRARY_ID });
  assert.ok(ds.queries.some((q) => q.includes('l.id::text = b.library_id AND l.deleted_at IS NULL')));
  assert.ok(ds.queries.some((q) => q.includes('ORDER BY b.updated_at DESC, b.id DESC')));

  await service.listSnapshots(SUPERADMIN_ACTOR, { scope: 'TENANT_ISOLATED' });
  assert.ok(ds.queries.some((q) => q.includes("'TENANT_SNAPSHOT'") && q.includes("'TENANT_DATABASES'")));

  const overview = await service.getOverview(SUPERADMIN_ACTOR);
  assert.equal(overview.lastDrillResult.status, 'VERIFICATION_ONLY');
  assert.equal(overview.tenantIsolationGuarantee, false);
  assert.equal(overview.lastDrillResult.simulatedRtoMinutes, null);
});

test('restore-operations verifies checksums with canonical event and blocks missing library / bad tenant / bad format', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminRestoreOperationsStoreRepository(ds as never);
  repo.verifyDumpFileAsync = async () => ({
    checksumMatch: true, actualSha256: 'a'.repeat(64), sizeBytes: 4096, entryCount: 1911, tableEntries: 172, durationSeconds: 2,
  });
  const service = new SuperadminRestoreOperationsService(repo);
  const controller = new SuperadminRestoreOperationsQueryController(service);

  await assert.rejects(() => service.executeRestore(SUPERADMIN_ACTOR, { snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, reason: 'Missing confirmation' }), /CONFIRM-RESTORE/);
  await service.executeRestore(SUPERADMIN_ACTOR, { snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, confirmationText: 'CONFIRM-RESTORE', reason: 'Checksum verification test' });
  const verified = await service.verifySnapshotChecksum(SUPERADMIN_ACTOR, SNAPSHOT_ID);
  assert.equal(verified.verified, true);
  assert.equal(verified.tableEntries, 172);
  assert.equal(ds.outboxEvents[1]?.eventType, 'RESTORE.SNAPSHOT.CHECKSUM_VERIFIED');
  assert.equal((await service.verifySnapshotChecksum(SUPERADMIN_ACTOR, BACKUP_ONLY_SNAPSHOT_ID)).verified, true);

  repo.verifyDumpFileAsync = async () => ({
    checksumMatch: false, actualSha256: 'b'.repeat(64), sizeBytes: 4096, entryCount: 1911, tableEntries: 172, durationSeconds: 1,
  });
  await assert.rejects(() => service.verifySnapshotChecksum(SUPERADMIN_ACTOR, SNAPSHOT_ID), SuperadminRestoreOperationsConflictException);
  repo.verifyDumpFileAsync = async () => ({
    checksumMatch: true, actualSha256: 'a'.repeat(64), sizeBytes: 4096, entryCount: 1911, tableEntries: 172, durationSeconds: 2,
  });

  await assert.rejects(() => service.verifySnapshotChecksum(SUPERADMIN_ACTOR, '33333333-3333-4333-8333-333333333333'), /was not found/i);
  await assert.rejects(() => service.executeRestore(SUPERADMIN_ACTOR, { snapshotId: SNAPSHOT_ID, targetLibraryId: MISSING_LIBRARY_ID, confirmationText: 'CONFIRM-RESTORE', reason: 'Missing library check' }), SuperadminRestoreOperationsNotFoundException);
  await assert.rejects(() => service.executeRestore(SUPERADMIN_ACTOR, { snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, targetTenantId: MISSING_LIBRARY_ID, reason: 'Mismatched tenant check' }), SuperadminRestoreOperationsValidationException);
  await assert.rejects(() => service.listSnapshots(SUPERADMIN_ACTOR, { tenantId: 'not-a-uuid' }), SuperadminRestoreOperationsValidationException);
  await assert.rejects(() => controller.list({ user: { actorId: SUPERADMIN_ACTOR.actorId, roleId: 'SUPERADMIN', permissions: SUPERADMIN_ACTOR.permissions } }, 'xml'), SuperadminRestoreOperationsValidationException);

  const rag = await controller.list({ user: { actorId: SUPERADMIN_ACTOR.actorId, roleId: 'SUPERADMIN', permissions: SUPERADMIN_ACTOR.permissions } }, 'rag');
  assert.equal((rag as { format: string; module: string }).format, 'rag');
  assert.equal((rag as { module: string }).module, 'data-restore-operations');
});

test('restore-operations fails closed, maps PG 23505/22P02, and enforces RBAC + validation', async () => {
  const uninitService = new SuperadminRestoreOperationsService(new SuperadminRestoreOperationsStoreRepository());
  await assert.rejects(() => uninitService.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);

  const ds = createFakeDataSource();
  const repo = new SuperadminRestoreOperationsStoreRepository(ds as never);
  const service = new SuperadminRestoreOperationsService(repo);

  ds.failNext('23505');
  await assert.rejects(
    () => repo.saveAsync({ id: '00000000-0000-4000-8000-000000000090', snapshotId: SNAPSHOT_ID, targetLibraryId: LIBRARY_ID, operationType: 'RESTORE', status: 'PENDING_VERIFICATION', reason: 'dup check', actorId: SUPERADMIN_ACTOR.actorId, checksumVerified: false, createdAt: '2026-12-13T10:00:00.000Z' }),
    SuperadminRestoreOperationsConflictException,
  );
  ds.failNext('22P02');
  await assert.rejects(() => repo.listAsync(), SuperadminRestoreOperationsValidationException);

  await assert.rejects(() => service.executeRestore(SUPERADMIN_ACTOR, { snapshotId: 'not-a-uuid', targetLibraryId: LIBRARY_ID, reason: 'Invalid uuid' }), SuperadminRestoreOperationsValidationException);
  await assert.rejects(() => service.list({ actorId: 'viewer-1', roleId: 'STAFF', permissions: [] }), /FORBIDDEN|permission|role|superadmin/i);
});

test('Unit 15 regressions: unwraps TypeORM RETURNING tuples, sanitizes verify errors, and formats Zod issues', async () => {
  assert.deepEqual(unwrapReturningRows([[{ id: 'x' }], 1]), [{ id: 'x' }]);
  assert.deepEqual(unwrapReturningRows([[], 0]), []);
  assert.deepEqual(unwrapReturningRows([{ id: 'y' }]), [{ id: 'y' }]);

  const tupleDs = {
    isInitialized: true,
    async transaction<T>(fn: (m: { query: (sql: string) => Promise<unknown> }) => Promise<T>): Promise<T> {
      return fn({
        async query(sql: string) {
          if (sql.includes('UPDATE public.superadmin_restore_operations_records')) return [[], 0];
          if (sql.includes('UPDATE public.superadmin_backup_operations_records')) return [[], 0];
          return [];
        },
      });
    },
    async query() { return []; },
  };
  const tupleRepo = new SuperadminRestoreOperationsStoreRepository(tupleDs as never);
  assert.equal(await tupleRepo.markChecksumVerifiedAsync(SNAPSHOT_ID), null);

  assert.equal(sanitizeVerifyError(new Error('RESTORE.OPERATIONS.PG_RESTORE_MISSING')), 'RESTORE.OPERATIONS.PG_RESTORE_MISSING');
  assert.equal(sanitizeVerifyError(new Error('ENOENT: C:\\secret\\path.dump')), 'Backup dump verification failed on disk.');
  assert.equal(formatRestoreZodIssues({ issues: [{ path: ['snapshotId'], message: 'Invalid uuid' }] }), 'snapshotId: Invalid uuid');
});
