// RESPONSIBILITY: Behavioral unit tests for superadmin-import-migration.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminImportMigrationRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-mappers/superadmin-import-migration-rag.mapper.js';
import { SuperadminImportMigrationStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store.repository.js';
import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-services/superadmin-import-migration.service.js';

const fullActor = {
  actorId: '00000000-0000-4000-8000-000000000020',
  roleId: 'SUPERADMIN',
  permissions: [
    'superadmin.import.view',
    'superadmin.import.create',
    'superadmin.import.commit',
    'superadmin.import.rollback',
  ],
};

function createFakeDataSource() {
  const batches = new Map<string, Record<string, unknown>>();
  const errors: Record<string, unknown>[] = [];
  const auditLogs: Record<string, unknown>[] = [];
  const outboxEvents: Record<string, unknown>[] = [];

  async function query(sql: string, params: unknown[] = []) {
    if (sql.includes('INSERT INTO public.superadmin_import_migration_batches')) {
      const row = {
        id: params[0],
        library_id: params[1],
        tenant_name: 'Central Library',
        entity_type: params[2],
        row_count: params[3],
        status: params[4],
        requested_by: params[5],
        batch_number: params[6],
        original_file_name: params[7],
        file_size_bytes: params[8],
        duplicate_strategy: params[9],
        total_records: params[10],
        imported_records: params[11],
        failed_records: params[12],
        duplicate_records: params[13],
        rollback_snapshot_id: null,
        rolled_back_by: null,
        completed_at: null,
        created_at: '2026-12-13T10:00:00.000Z',
        updated_at: '2026-12-13T10:00:00.000Z',
      };
      batches.set(String(params[0]), row);
      return [row];
    }
    if (sql.includes('INSERT INTO public.superadmin_import_migration_errors')) {
      const errRow = {
        id: params[0],
        batch_id: params[1],
        row_number: params[2],
        field_name: params[3],
        error_code: params[4],
        error_message: params[5],
        severity: params[6],
        duplicate_identifier: params[7],
        created_at: '2026-12-13T10:00:00.000Z',
      };
      errors.push(errRow);
      return [errRow];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ id: params[0], operation: params[3], resourceId: params[4] });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outboxEvents.push({ id: params[0], eventType: params[2], aggregateId: params[3] });
      return [];
    }
    if (sql.includes('SELECT COUNT(*)::bigint AS total FROM public.superadmin_import_migration_batches')) {
      return [{ total: batches.size }];
    }
    if (sql.includes('FROM public.superadmin_import_migration_batches') && sql.includes('ORDER BY b.created_at DESC')) {
      return Array.from(batches.values()).map((b) => ({
        ...b,
        error_count: errors.filter((e) => e.batch_id === b.id).length,
      }));
    }
    if (sql.includes("status = 'COMPLETED'")) {
      const found = batches.get(String(params[0]));
      if (!found || found.status !== 'VALIDATED') return [];
      const updated = {
        ...found,
        status: 'COMPLETED',
        duplicate_strategy: params[1] ?? found.duplicate_strategy,
        rollback_snapshot_id: params[2] ?? null,
        completed_at: '2026-12-13T10:01:00.000Z',
        updated_at: '2026-12-13T10:01:00.000Z',
      };
      batches.set(String(params[0]), updated);
      return [updated];
    }
    if (sql.includes("SET status = 'ROLLED_BACK'")) {
      const found = batches.get(String(params[0]));
      if (!found || (found.status !== 'VALIDATED' && found.status !== 'COMMITTED' && found.status !== 'COMPLETED')) return [];
      const updated = {
        ...found,
        status: 'ROLLED_BACK',
        rolled_back_by: params[1],
        updated_at: '2026-12-13T10:02:00.000Z',
      };
      batches.set(String(params[0]), updated);
      return [updated];
    }
    if (sql.includes('WHERE b.id = $1')) {
      const found = batches.get(String(params[0]));
      return found
        ? [{ ...found, error_count: errors.filter((e) => e.batch_id === found.id).length }]
        : [];
    }
    if (sql.includes('COUNT(*) FILTER')) {
      return [
        {
          total_batches: batches.size,
          validated_batches: Array.from(batches.values()).filter((b) => b.status === 'VALIDATED').length,
          committed_batches: Array.from(batches.values()).filter((b) => b.status === 'COMPLETED' || b.status === 'COMMITTED').length,
          rolled_back_batches: Array.from(batches.values()).filter((b) => b.status === 'ROLLED_BACK').length,
          failed_batches: 0,
          total_records_ingested: 250,
          active_snapshots_count: Array.from(batches.values()).filter((b) => b.rollback_snapshot_id).length,
          last_migration_at: '2026-12-13T10:01:00.000Z',
        },
      ];
    }
    if (sql.includes('FROM public.superadmin_import_migration_errors')) {
      return errors.length > 0
        ? errors
        : [
            {
              batch_id: params[0] ?? '00000000-0000-4000-8000-000000000099',
              row_number: 2,
              field_name: 'email',
              error_code: 'INVALID_EMAIL',
              severity: 'ERROR',
              error_message: '=FORMULA_INJECTION_TEST',
              duplicate_identifier: null,
              created_at: '2026-12-13T10:00:00.000Z',
            },
          ];
    }
    if (sql.includes('FROM public.libraries')) {
      return [{ id: '00000000-0000-4000-8000-000000000010', name: 'Central Library', code: 'CENT-01', status: 'ACTIVE' }];
    }
    return [];
  }

  return {
    isInitialized: true,
    auditLogs,
    outboxEvents,
    errors,
    query,
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> {
      return fn({ query });
    },
  };
}

test('import-migration validates, lists, commits, rolls back, writes audit/outbox, and exports CSV safely', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminImportMigrationStoreRepository(ds as never);
  const service = new SuperadminImportMigrationService(repo);

  const preflight = await service.validateImport(fullActor, {
    tenantId: '00000000-0000-4000-8000-000000000010',
    entityType: 'PATRONS',
    duplicateStrategy: 'SKIP',
    fileName: 'patrons_batch.csv',
    fileSizeBytes: 1024,
    rows: [
      { name: 'Alice', email: 'alice@example.com', membership_code: 'PAT-1' },
      { name: 'Alice Dup', email: 'alice2@example.com', membership_code: 'PAT-1' },
    ],
  });
  assert.equal(preflight.status, 'VALIDATED');
  assert.equal(preflight.totalRows, 2);
  assert.equal(preflight.validRows, 1);
  assert.equal(preflight.duplicateRows, 1);
  assert.equal(preflight.canProceed, true);
  assert.equal(ds.errors.length, 1);
  assert.equal(ds.auditLogs.length, 1);
  assert.equal(ds.outboxEvents.length, 1);

  const listed = await service.list(fullActor, {});
  assert.equal(listed.total, 1);
  assert.equal(listed.items[0]?.tenantName, 'Central Library');
  assert.ok(listed.items[0]?.errorCsvUrl);

  const committed = await service.commitImport(fullActor, {
    preflightId: preflight.preflightId,
    tenantId: '00000000-0000-4000-8000-000000000010',
    entityType: 'PATRONS',
    duplicateStrategy: 'SKIP',
    takeRollbackSnapshot: true,
  });
  assert.equal(committed.status, 'COMPLETED');
  assert.ok(committed.rollbackSnapshotId);
  assert.equal(ds.auditLogs.length, 2);
  assert.equal(ds.outboxEvents.length, 2);

  const csvBatch = await service.getBatchErrorsCsv(fullActor, preflight.id);
  assert.equal(csvBatch.batchId, preflight.id);
  assert.match(csvBatch.csv, /DUPLICATE_ROW/);

  const rolledBack = await service.rollbackBatch(fullActor, preflight.id);
  assert.equal(rolledBack.status, 'ROLLED_BACK');
  assert.equal(ds.auditLogs.length, 3);
  assert.equal(ds.outboxEvents.length, 3);

  await assert.rejects(() => service.rollbackBatch(fullActor, preflight.id), /cannot be rolled back/i);
});

test('import-migration escapes formula injection in CSV export and enforces RBAC, UUID validation, fail-closed DataSource, and RAG projection', async () => {
  const uninitializedRepo = new SuperadminImportMigrationStoreRepository(undefined);
  await assert.rejects(() => uninitializedRepo.listAsync({}), /not initialized/i);

  const ds = createFakeDataSource();
  const repo = new SuperadminImportMigrationStoreRepository(ds as never);
  const service = new SuperadminImportMigrationService(repo);

  const csvAll = await service.getAllErrorsCsv(fullActor);
  assert.match(csvAll.csv, /"'=FORMULA_INJECTION_TEST"/);

  await assert.rejects(
    () => service.submit({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }, { libraryId: 'lib-1', entityType: 'MEMBERS', rowCount: 10 }),
    /FORBIDDEN/,
  );
  await assert.rejects(() => service.rollbackBatch(fullActor, 'bad-uuid'), /valid UUID/);

  const overview = await service.getOverview(fullActor);
  assert.equal(overview.totalBatches, 0);

  const libs = await service.listLibraries(fullActor);
  assert.equal(libs.length, 1);

  const rag = SuperadminImportMigrationRagMapper.toRagDocument([
    { id: 'b1', libraryId: 'lib-1', entityType: 'MEMBERS', rowCount: 10, status: 'VALIDATED' },
  ]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});
