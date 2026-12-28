// RESPONSIBILITY: Behavioral unit tests for Reading Room superadmin-import-migration (real DB inserts, duplicate checks, overwrite/rollback, strict DTOs).

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminImportMigrationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-controllers/superadmin-import-migration-query.controller.js';
import {
  SuperadminImportMigrationConflictException,
  SuperadminImportMigrationNotFoundException,
  SuperadminImportMigrationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import { SuperadminImportMigrationRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-mappers/superadmin-import-migration-rag.mapper.js';
import { SuperadminImportMigrationStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store.repository.js';
import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-services/superadmin-import-migration.service.js';

const LIB_ID = '00000000-0000-4000-8000-000000000010';
const OTHER_LIB_ID = '00000000-0000-4000-8000-000000000011';
const BRANCH_ID = '00000000-0000-4000-8000-000000000012';
const fullActor = {
  actorId: '00000000-0000-4000-8000-000000000020',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.import.view', 'superadmin.import.create', 'superadmin.import.commit', 'superadmin.import.rollback'],
};

function createFakeDataSource() {
  const batches = new Map<string, Record<string, unknown>>();
  const members = new Map<string, Record<string, unknown>>();
  const seats = new Map<string, Record<string, unknown>>();
  const errors: Record<string, unknown>[] = [];
  const auditLogs: Record<string, unknown>[] = [];
  const outboxEvents: Record<string, unknown>[] = [];
  const queries: string[] = [];
  let nextError: (Error & { code?: string }) | null = null;

  async function query(sql: string, params: unknown[] = []) {
    queries.push(sql);
    if (nextError) { const err = nextError; nextError = null; throw err; }
    if (sql.includes('INSERT INTO public.superadmin_import_migration_batches')) {
      const row = {
        id: params[0], library_id: params[1], tenant_name: 'Central Library', entity_type: params[2],
        row_count: params[3], status: params[4], requested_by: params[5], batch_number: params[6],
        original_file_name: params[7], file_size_bytes: params[8], duplicate_strategy: params[9],
        total_records: params[10], imported_records: 0, failed_records: params[11], duplicate_records: params[12],
        metadata: JSON.parse(String(params[13])), rollback_snapshot_id: null, rolled_back_by: null,
        completed_at: null, created_at: '2026-12-13T10:00:00.000Z', updated_at: '2026-12-13T10:00:00.000Z',
      };
      batches.set(String(params[0]), row);
      return [row];
    }
    if (sql.includes('INSERT INTO public.superadmin_import_migration_errors')) {
      const errRow = { id: params[0], batch_id: params[1], row_number: params[2], field_name: params[3], error_code: params[4], error_message: params[5], severity: params[6], duplicate_identifier: params[7], created_at: '2026-12-13T10:00:00.000Z' };
      errors.push(errRow);
      return [errRow];
    }
    if (sql.includes('INSERT INTO public.admin_members')) {
      const row = { id: params[0], library_id: params[1], branch_id: params[2], email: params[3], name: params[4], phone: params[5], deleted_at: null };
      members.set(String(params[0]), row);
      return [row];
    }
    if (sql.includes('UPDATE public.admin_members SET deleted_at = NOW()')) {
      const ids = params[0] as string[];
      for (const id of ids) { const m = members.get(id); if (m) m.deleted_at = '2026-12-13T10:05:00.000Z'; }
      return [];
    }
    if (sql.includes('SELECT LOWER(email) AS k FROM public.admin_members')) {
      return Array.from(members.values()).filter((m) => !m.deleted_at).map((m) => ({ k: String(m.email).toLowerCase() }));
    }
    if (sql.includes('FROM public.admin_members WHERE library_id = $1::uuid AND LOWER(email)')) {
      return Array.from(members.values()).filter((m) => !m.deleted_at && String(m.email).toLowerCase() === String(params[1]).toLowerCase());
    }
    if (sql.includes('SELECT LOWER(seat_code) AS k FROM public.admin_seats')) return Array.from(seats.values()).map((s) => ({ k: String(s.seat_code).toLowerCase() }));
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ id: params[0], operation: params[3], resourceId: params[4], oldValue: params[8] ? JSON.parse(String(params[8])) : null, hasTextCast: sql.includes('$5::text') });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) { outboxEvents.push({ id: params[0], eventType: params[2], aggregateId: params[3] }); return []; }
    if (sql.includes('SELECT COUNT(*)::bigint AS total FROM public.superadmin_import_migration_batches')) return [{ total: batches.size }];
    if (sql.includes('FROM public.superadmin_import_migration_batches') && sql.includes('FOR UPDATE')) {
      const found = batches.get(String(params[0]));
      return found ? [found] : [];
    }
    if (sql.includes("SET status = 'COMPLETED'")) {
      const found = batches.get(String(params[0]));
      if (!found || found.status !== 'VALIDATED') return [];
      const updated = { ...found, status: 'COMPLETED', duplicate_strategy: params[1], rollback_snapshot_id: params[2], imported_records: params[3], metadata: JSON.parse(String(params[4])), completed_at: '2026-12-13T10:01:00.000Z', updated_at: '2026-12-13T10:01:00.000Z' };
      batches.set(String(params[0]), updated);
      return [updated];
    }
    if (sql.includes("SET status = 'ROLLED_BACK'")) {
      const found = batches.get(String(params[0]));
      if (!found || (found.status !== 'VALIDATED' && found.status !== 'COMMITTED' && found.status !== 'COMPLETED')) return [];
      const updated = { ...found, status: 'ROLLED_BACK', rolled_back_by: params[1], updated_at: '2026-12-13T10:02:00.000Z' };
      batches.set(String(params[0]), updated);
      return [updated];
    }
    if (sql.includes('FROM public.superadmin_import_migration_batches') && sql.includes('ORDER BY b.created_at DESC, b.id DESC')) {
      return Array.from(batches.values()).map((b) => ({ ...b, error_count: errors.filter((e) => e.batch_id === b.id).length }));
    }
    if (sql.includes('FROM public.libraries WHERE id = $1::uuid')) return params[0] === LIB_ID ? [{ id: LIB_ID }] : [];
    if (sql.includes('FROM public.branches b WHERE b.id = $1::uuid')) return params[0] === BRANCH_ID && params[1] === LIB_ID ? [{ name: 'Main Branch' }] : [];
    if (sql.includes('FROM public.branches b')) return [{ id: BRANCH_ID, library_id: LIB_ID, name: 'Main Branch', code: 'MAIN', status: 'active' }];
    if (sql.includes('FROM public.libraries')) return [{ id: LIB_ID, name: 'Central Library', code: 'CENT-01', status: 'ACTIVE' }];
    if (sql.includes('WHERE b.id = $1')) {
      const found = batches.get(String(params[0]));
      return found ? [{ ...found, error_count: errors.filter((e) => e.batch_id === found.id).length }] : [];
    }
    if (sql.includes('COUNT(*) FILTER')) {
      return [{ total_batches: batches.size, validated_batches: 0, committed_batches: 1, rolled_back_batches: 0, failed_batches: 0, total_records_ingested: 1, active_snapshots_count: 1, last_migration_at: '2026-12-13T10:01:00.000Z' }];
    }
    if (sql.includes('FROM public.superadmin_import_migration_errors')) {
      return errors.length > 0 ? errors : [{ batch_id: params[0] ?? '00000000-0000-4000-8000-000000000099', row_number: 2, field_name: 'email', error_code: 'INVALID_EMAIL', severity: 'ERROR', error_message: '=FORMULA_INJECTION_TEST', duplicate_identifier: null, created_at: '2026-12-13T10:00:00.000Z' }];
    }
    return [];
  }

  return {
    isInitialized: true, members, errors, auditLogs, outboxEvents, queries,
    failNext(code: string) { const e = new Error(`Simulated PG ${code}`) as Error & { code?: string }; e.code = code; nextError = e; },
    query,
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> { return fn({ query }); },
  };
}

test('import-migration stages, detects DB duplicates, inserts real admin_members rows, and soft-deletes on rollback', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminImportMigrationStoreRepository(ds as never);
  const service = new SuperadminImportMigrationService(repo);

  const preflight = await service.validateImport(fullActor, {
    tenantId: LIB_ID, branchId: BRANCH_ID, entityType: 'MEMBERS', duplicateStrategy: 'SKIP',
    fileName: 'members.csv', fileSizeBytes: 512,
    rows: [
      { name: 'Alice', email: 'alice@example.com', phone: '9876543210', join_date: '2026-01-01', expiry_date: '2026-06-01' },
      { name: 'Alice Dup', email: 'alice@example.com', phone: '9876543210', join_date: '2026-01-01', expiry_date: '2026-06-01' },
    ],
  });
  assert.equal(preflight.status, 'VALIDATED');
  assert.equal(preflight.validRows, 1);
  assert.equal(preflight.duplicateRows, 1);
  assert.equal(preflight.canProceed, true);
  assert.equal(ds.members.size, 0);

  await assert.rejects(() => service.commitImport(fullActor, { preflightId: preflight.preflightId, tenantId: OTHER_LIB_ID }), SuperadminImportMigrationConflictException);

  const committed = await service.commitImport(fullActor, { preflightId: preflight.preflightId, tenantId: LIB_ID, entityType: 'MEMBERS', duplicateStrategy: 'SKIP', takeRollbackSnapshot: true });
  assert.equal(committed.status, 'COMPLETED');
  assert.equal(committed.importedRecords, 1);
  assert.equal(ds.members.size, 1);
  const [insertedMember] = Array.from(ds.members.values());
  assert.equal(insertedMember?.deleted_at, null);

  // Second preflight detects Alice as DUPLICATE_IN_DB!
  const dupPreflight = await service.validateImport(fullActor, {
    tenantId: LIB_ID, branchId: BRANCH_ID, entityType: 'MEMBERS', duplicateStrategy: 'ERROR',
    fileName: 'members2.csv', fileSizeBytes: 256,
    rows: [{ name: 'Alice', email: 'alice@example.com', phone: '9876543210', join_date: '2026-01-01', expiry_date: '2026-06-01' }],
  });
  assert.equal(dupPreflight.duplicateRows, 1);
  assert.equal(dupPreflight.issues[0]?.errorCode, 'DUPLICATE_IN_DB');
  assert.equal(dupPreflight.canProceed, false);

  // Real rollback soft-deletes the inserted member!
  const rolledBack = await service.rollbackBatch(fullActor, preflight.id);
  assert.equal(rolledBack.status, 'ROLLED_BACK');
  assert.ok(insertedMember?.deleted_at);
  assert.equal(ds.outboxEvents.some((e) => e.eventType === 'IMPORT.BATCH.ROLLED_BACK'), true);
  await service.rollbackBatch(fullActor, dupPreflight.id);
});

test('import-migration rejects .xlsx/.mrc, legacy entities, mismatched branch, and invalid rows', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminImportMigrationStoreRepository(ds as never);
  const service = new SuperadminImportMigrationService(repo);

  await assert.rejects(() => service.submit(fullActor, { tenantId: OTHER_LIB_ID, branchId: BRANCH_ID, entityType: 'MEMBERS', fileName: 'm.csv', fileSizeBytes: 100, rows: [{ name: 'A' }] }), SuperadminImportMigrationNotFoundException);
  await assert.rejects(() => service.submit(fullActor, { tenantId: LIB_ID, branchId: OTHER_LIB_ID, entityType: 'MEMBERS', fileName: 'm.csv', fileSizeBytes: 100, rows: [{ name: 'A' }] }), SuperadminImportMigrationValidationException);
  await assert.rejects(() => service.submit(fullActor, { tenantId: LIB_ID, branchId: BRANCH_ID, entityType: 'MEMBERS', fileName: 'legacy.xlsx', fileSizeBytes: 100, rows: [{ name: 'A' }] }), SuperadminImportMigrationValidationException);
  await assert.rejects(() => service.submit(fullActor, { tenantId: LIB_ID, branchId: BRANCH_ID, entityType: 'MEMBERS', fileName: 'legacy.mrc', fileSizeBytes: 100, rows: [{ name: 'A' }] }), SuperadminImportMigrationValidationException);
  await assert.rejects(() => service.submit(fullActor, { tenantId: LIB_ID, branchId: BRANCH_ID, entityType: 'PATRONS', fileName: 'm.csv', fileSizeBytes: 100, rows: [{ name: 'A' }] }), SuperadminImportMigrationValidationException);
  await assert.rejects(() => service.submit(fullActor, { tenantId: LIB_ID, branchId: BRANCH_ID, entityType: 'CIRCULATION_HISTORY', fileName: 'm.csv', fileSizeBytes: 100, rows: [{ name: 'A' }] }), SuperadminImportMigrationValidationException);

  const badBatch = await service.submit(fullActor, {
    tenantId: LIB_ID, branchId: BRANCH_ID, entityType: 'MEMBERS', fileName: 'bad.csv', fileSizeBytes: 100,
    rows: [{ name: 'Bad', email: 'not-an-email', phone: '12', join_date: '2026-06-01', expiry_date: '2026-01-01' }],
  });
  assert.equal(badBatch.invalidRows, 1);
  assert.equal(badBatch.canProceed, false);
  await assert.rejects(() => service.commitImport(fullActor, { preflightId: badBatch.id, tenantId: LIB_ID }), SuperadminImportMigrationConflictException);
  await service.rollbackBatch(fullActor, badBatch.id);
});

test('import-migration maps PG errors, validates ?format=, escapes CSV formulas, lists branches, and enforces RBAC + RAG', async () => {
  const uninitializedRepo = new SuperadminImportMigrationStoreRepository(undefined);
  await assert.rejects(() => uninitializedRepo.listAsync({}), /not initialized/i);

  const ds = createFakeDataSource();
  const repo = new SuperadminImportMigrationStoreRepository(ds as never);
  const service = new SuperadminImportMigrationService(repo);
  const controller = new SuperadminImportMigrationQueryController(service);

  assert.match((await service.getAllErrorsCsv(fullActor)).csv, /"'=FORMULA_INJECTION_TEST"/);
  assert.equal((await service.listBranches(fullActor, LIB_ID)).length, 1);
  await assert.rejects(() => service.submit({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }, { libraryId: LIB_ID, branchId: BRANCH_ID, entityType: 'MEMBERS', fileName: 'a.csv', fileSizeBytes: 100, rows: [{}] }), /FORBIDDEN/);
  await assert.rejects(() => service.rollbackBatch(fullActor, 'bad-uuid'), /valid UUID/);
  await assert.rejects(() => controller.list({ user: { sub: fullActor.actorId, role: 'SUPERADMIN', permissions: fullActor.permissions } }, 'xml'), SuperadminImportMigrationValidationException);

  ds.failNext('22P02');
  await assert.rejects(() => repo.findByIdAsync('bad'), SuperadminImportMigrationValidationException);

  const rag = SuperadminImportMigrationRagMapper.toRagDocument([{ id: 'b1', libraryId: LIB_ID, entityType: 'MEMBERS', rowCount: 10, status: 'VALIDATED' }]);
  assert.equal(rag.format, 'rag');
});

test('import-migration commit rejects negative/malformed amounts and enforces deleted_at IS NULL on OVERWRITE (INF-07)', async () => {
  const { executeImportCommitAsync } = await import('@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-commit.helper.js');
  const seenSql: string[] = [];
  const fakeQuery = async (sql: string) => {
    seenSql.push(sql);
    if (sql.includes('FROM public.admin_lockers')) return [{ id: 'l1', key_number: 'K1', seat_number: 'S1', status: 'FREE', deleted_at: null }];
    return [];
  };
  await executeImportCommitAsync(fakeQuery, {
    entityType: 'LOCKERS', libraryId: LIB_ID, branchId: BRANCH_ID, duplicateStrategy: 'OVERWRITE',
    rows: [{ locker_code: 'L-1', status: 'FREE' }],
  });
  assert.ok(seenSql.some((s) => s.includes('FROM public.admin_lockers') && s.includes('AND deleted_at IS NULL')));
  assert.ok(seenSql.some((s) => s.includes('UPDATE public.admin_lockers') && !s.includes('deleted_at = NULL') && s.includes('AND deleted_at IS NULL')));

  await assert.rejects(
    () => executeImportCommitAsync(async () => [], {
      entityType: 'MEMBERS', libraryId: LIB_ID, branchId: BRANCH_ID, duplicateStrategy: 'SKIP',
      rows: [{ email: 'neg@x.com', name: 'Neg', phone: '9876543210', join_date: '2026-01-01', expiry_date: '2026-06-01', total_paid: '-50.00' }],
    }),
    SuperadminImportMigrationValidationException,
  );
  await assert.rejects(
    () => executeImportCommitAsync(async () => [], {
      entityType: 'MEMBERS', libraryId: LIB_ID, branchId: BRANCH_ID, duplicateStrategy: 'SKIP',
      rows: [{ email: 'bad@x.com', name: 'Bad', phone: '9876543210', join_date: '2026-01-01', expiry_date: '2026-06-01', due_fee_minor: '12.34' }],
    }),
    SuperadminImportMigrationValidationException,
  );
});
