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
  return {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []) {
      if (sql.includes('INSERT INTO public.superadmin_import_migration_batches')) {
        const row = {
          id: params[0],
          library_id: params[1],
          entity_type: params[2],
          row_count: params[3],
          status: params[4],
          requested_by: params[5],
          rolled_back_by: null,
          created_at: '2026-12-13T10:00:00.000Z',
          updated_at: '2026-12-13T10:00:00.000Z',
        };
        batches.set(String(params[0]), row);
        return [row];
      }
      if (sql.includes('SELECT COUNT(*)::bigint AS total FROM public.superadmin_import_migration_batches')) {
        return [{ total: batches.size }];
      }
      if (sql.includes('FROM public.superadmin_import_migration_batches') && sql.includes('ORDER BY created_at DESC')) {
        return Array.from(batches.values());
      }
      if (sql.includes("SET status = 'COMMITTED'")) {
        const found = batches.get(String(params[0]));
        if (!found || found.status !== 'VALIDATED') return [];
        const updated = { ...found, status: 'COMMITTED', updated_at: '2026-12-13T10:01:00.000Z' };
        batches.set(String(params[0]), updated);
        return [updated];
      }
      if (sql.includes("SET status = 'ROLLED_BACK'")) {
        const found = batches.get(String(params[0]));
        if (!found || (found.status !== 'VALIDATED' && found.status !== 'COMMITTED')) return [];
        const updated = {
          ...found,
          status: 'ROLLED_BACK',
          rolled_back_by: params[1],
          updated_at: '2026-12-13T10:02:00.000Z',
        };
        batches.set(String(params[0]), updated);
        return [updated];
      }
      if (sql.includes('WHERE id = $1')) {
        const found = batches.get(String(params[0]));
        return found ? [found] : [];
      }
      if (sql.includes('COUNT(*) FILTER')) {
        return [{ total_batches: 1, validated_batches: 1, committed_batches: 0, rolled_back_batches: 0, failed_batches: 0 }];
      }
      if (sql.includes('FROM public.superadmin_import_migration_errors')) {
        return [
          {
            batch_id: params[0] ?? '00000000-0000-4000-8000-000000000099',
            row_number: 2,
            field_name: 'email',
            error_code: 'INVALID_EMAIL',
            error_message: '=FORMULA_INJECTION_TEST',
            created_at: '2026-12-13T10:00:00.000Z',
          },
        ];
      }
      return [];
    },
  };
}

test('import-migration validates, lists, commits, rolls back, and exports CSV safely', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminImportMigrationStoreRepository(ds as never);
  const service = new SuperadminImportMigrationService(repo);

  const batch = await service.submit(fullActor, { libraryId: 'lib-1', entityType: 'MEMBERS', rowCount: 250 });
  assert.equal(batch.status, 'VALIDATED');

  const listed = await service.list(fullActor, {});
  assert.equal(listed.total, 1);

  const committed = await service.commitImport(fullActor, { batchId: batch.id });
  assert.equal(committed.status, 'COMMITTED');

  const csvAll = await service.getAllErrorsCsv(fullActor);
  assert.match(csvAll.csv, /"'=FORMULA_INJECTION_TEST"/);

  const csvBatch = await service.getBatchErrorsCsv(fullActor, batch.id);
  assert.equal(csvBatch.batchId, batch.id);

  const rolledBack = await service.rollbackBatch(fullActor, batch.id);
  assert.equal(rolledBack.status, 'ROLLED_BACK');

  await assert.rejects(() => service.rollbackBatch(fullActor, batch.id), /cannot be rolled back/i);
});

test('import-migration enforces RBAC, UUID validation, fail-closed DataSource, and RAG projection', async () => {
  const uninitializedRepo = new SuperadminImportMigrationStoreRepository(undefined);
  await assert.rejects(() => uninitializedRepo.listAsync({}), /not initialized/i);

  const ds = createFakeDataSource();
  const repo = new SuperadminImportMigrationStoreRepository(ds as never);
  const service = new SuperadminImportMigrationService(repo);

  await assert.rejects(
    () => service.submit({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }, { libraryId: 'lib-1', entityType: 'MEMBERS', rowCount: 10 }),
    /FORBIDDEN/,
  );
  await assert.rejects(() => service.rollbackBatch(fullActor, 'bad-uuid'), /valid UUID/);

  const overview = await service.getOverview(fullActor);
  assert.equal(overview.totalBatches, 1);

  const rag = SuperadminImportMigrationRagMapper.toRagDocument([
    { id: 'b1', libraryId: 'lib-1', entityType: 'MEMBERS', rowCount: 10, status: 'VALIDATED' },
  ]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});
