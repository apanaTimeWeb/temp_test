// RESPONSIBILITY: Behavioral unit tests for data-export-management (branch ownership, outbox events, UTC metrics, RBAC, RAG mapper).

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SuperadminExportManagementConflictException,
  SuperadminExportManagementValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-exceptions/superadmin-export-management-exceptions.js';
import { SuperadminExportManagementRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-mappers/superadmin-export-management-rag.mapper.js';
import { SuperadminExportManagementStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store.repository.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-services/superadmin-export-management.service.js';

const fullActor = {
  actorId: '00000000-0000-4000-8000-000000000010',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.export.view', 'superadmin.export.create', 'superadmin.export.cancel'],
};
const LIB_1 = '00000000-0000-4000-8000-000000000001';
const BRANCH_1 = '00000000-0000-4000-8000-000000000002';
const BRANCH_WRONG = '00000000-0000-4000-8000-000000000099';

function createFakeDataSource() {
  const jobs = new Map<string, Record<string, unknown>>();
  const calls: Array<{ sql: string; params: unknown[] }> = [];
  return {
    isInitialized: true,
    calls,
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      if (sql.includes('INSERT INTO public.superadmin_export_management_jobs')) {
        const row = {
          id: params[0], dataset: params[1], scope: params[2], format: params[3], status: params[4],
          library_id: params[5], branch_id: params[6],
          metadata: typeof params[7] === 'string' ? JSON.parse(params[7]) : params[7],
          requested_by: params[8], reason: params[9], artifact_ref: null, sha256_checksum: null, size_bytes: null,
          created_at: '2026-12-13T10:00:00.000Z', updated_at: '2026-12-13T10:00:00.000Z',
        };
        jobs.set(String(params[0]), row);
        return [row];
      }
      if (sql.includes('SELECT COUNT(*)::bigint AS total FROM public.superadmin_export_management_jobs')) return [{ total: jobs.size }];
      if (sql.includes('FROM public.superadmin_export_management_jobs') && sql.includes('ORDER BY j.created_at DESC')) return Array.from(jobs.values());
      if (sql.includes("SET status = 'READY'")) {
        const found = jobs.get(String(params[0]));
        if (!found) return [];
        const updated = { ...found, status: 'READY', artifact_ref: params[1], sha256_checksum: params[2], size_bytes: params[3], updated_at: '2026-12-13T10:00:05.000Z' };
        jobs.set(String(params[0]), updated);
        return [updated];
      }
      if (sql.includes("SET status = 'CANCELLED'")) {
        const found = jobs.get(String(params[0]));
        if (!found || (found.status !== 'QUEUED' && found.status !== 'PROCESSING')) return [];
        const updated = { ...found, status: 'CANCELLED', updated_at: '2026-12-13T10:01:00.000Z' };
        jobs.set(String(params[0]), updated);
        return [updated];
      }
      if (sql.includes('WHERE j.id = $1')) {
        const found = jobs.get(String(params[0]));
        return found ? [found] : [];
      }
      if (sql.includes('COUNT(*) FILTER')) {
        return [{ total_jobs: 2, queued_jobs: 1, processing_jobs: 0, ready_jobs: 1, completed_today_jobs: 0, cancelled_jobs: 0, failed_jobs: 0, total_bytes: 512 }];
      }
      if (sql.includes('FROM public.libraries')) return [{ library_id: LIB_1, name: 'Central Library', status: 'ACTIVE' }];
      if (sql.includes('SELECT b.id FROM public.branches b WHERE b.id = $1::uuid')) {
        return params[0] === BRANCH_1 && params[1] === LIB_1 ? [{ id: BRANCH_1 }] : [];
      }
      if (sql.includes('FROM public.branches')) return [{ branch_id: BRANCH_1, library_id: LIB_1, name: 'Main Branch', status: 'ACTIVE' }];
      return [];
    },
  };
}

test('export-management queues jobs, enforces branch ownership, emits outbox on cancel, and guards downloads', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminExportManagementStoreRepository(ds as never);
  repo.generateExportArtifactAsync = async (input) => ({
    artifactRef: `platform/exports/${input.jobId}.csv`,
    sha256Checksum: 'a'.repeat(64),
    sizeBytes: 256,
    fileName: `${input.jobId}.csv`,
    contentType: 'text/csv; charset=utf-8',
  });
  repo.readVerifiedArtifactAsync = async (artifactRef) => ({
    buffer: Buffer.from('_entity,id\nINVOICES,1\n'),
    fileName: artifactRef.split('/').pop() ?? 'export.csv',
    contentType: 'text/csv; charset=utf-8',
  });
  const service = new SuperadminExportManagementService(repo);

  const job = await service.requestExport(fullActor, { dataset: 'INVOICES', format: 'CSV' });
  assert.equal(job.status, 'READY');
  assert.equal(job.sizeBytes, 256);
  assert.equal(job.sha256Checksum, 'a'.repeat(64));

  const listResult = await service.list(fullActor, {});
  assert.equal(listResult.total, 1);
  assert.match(ds.calls.find((c) => c.sql.includes('ORDER BY j.created_at DESC'))?.sql ?? '', /j\.created_at DESC, j\.id DESC/);

  const downloaded = await service.downloadJob(fullActor, job.id);
  assert.ok(downloaded.buffer.length > 0);
  assert.equal(downloaded.contentType, 'text/csv; charset=utf-8');

  await assert.rejects(() => service.cancelExport(fullActor, job.id), /cannot be cancelled/i);

  const pendingJob = await repo.saveAsync({ id: '22222222-2222-4222-8222-222222222222', dataset: 'INVOICES', format: 'CSV', status: 'QUEUED' });
  await assert.rejects(() => service.downloadJob(fullActor, pendingJob.id), /ready for download/i);
  const cancelled = await service.cancelExport(fullActor, pendingJob.id);
  assert.equal(cancelled.status, 'CANCELLED');
  assert.ok(ds.calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params[2] === 'EXPORT.JOB.CANCELLED'));
  assert.ok(ds.calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.sql.includes('$4::text')));

  await assert.rejects(
    () => service.requestExport(fullActor, { scope: 'BRANCH', tenantId: LIB_1, branchId: BRANCH_WRONG, format: 'CSV', entities: ['members'] }),
    SuperadminExportManagementValidationException,
  );
  await assert.rejects(
    () => service.requestExport(fullActor, { scope: 'TENANT', tenantId: LIB_1, format: 'ENCRYPTED_ZIP', entities: ['members'] }),
    SuperadminExportManagementValidationException,
  );
  await assert.rejects(
    () => service.requestExport(fullActor, { scope: 'TENANT', tenantId: LIB_1, format: 'SQL_DUMP', entities: ['members'] }),
    SuperadminExportManagementValidationException,
  );
  await assert.rejects(
    () => service.requestExport(fullActor, { dataset: 'INVOICES', format: 'CSV', encryptionPassword: 'legacy-field-rejected' }),
    SuperadminExportManagementValidationException,
  );

  const branchJob = await service.requestExport(fullActor, {
    scope: 'BRANCH', tenantId: LIB_1, branchId: BRANCH_1, format: 'JSON', entities: ['members', 'seats'], reason: 'Branch compliance export',
  });
  assert.equal(branchJob.scope, 'BRANCH');
  await assert.rejects(() => service.cancelExport(fullActor, pendingJob.id), /cannot be cancelled/i);
});

test('export-management enforces RBAC, format validation, UTC completedTodayCount, lookups, and PG error mapping', async () => {
  const ds = createFakeDataSource();
  const service = new SuperadminExportManagementService(new SuperadminExportManagementStoreRepository(ds as never));

  assert.equal(service.validateResponseFormat('rag'), 'rag');
  assert.throws(() => service.validateResponseFormat('xml'), SuperadminExportManagementValidationException);
  await assert.rejects(() => service.requestExport({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }, { dataset: 'INVOICES', format: 'CSV' }), /FORBIDDEN/);
  await assert.rejects(() => service.cancelExport(fullActor, 'not-a-uuid'), /valid UUID/);

  const overview = await service.getOverview(fullActor);
  assert.equal(overview.readyJobs, 1);
  assert.equal(overview.completedTodayCount, 0);
  assert.equal((await service.listTenants(fullActor)).total, 1);
  assert.equal((await service.listBranches(fullActor, LIB_1)).total, 1);

  const conflictRepo = new SuperadminExportManagementStoreRepository({ isInitialized: true, query: async () => { throw { code: '23505' }; } } as never);
  await assert.rejects(
    () => conflictRepo.saveAsync({ id: '11111111-1111-4111-8111-111111111111', dataset: 'INVOICES', format: 'CSV', status: 'QUEUED' }),
    SuperadminExportManagementConflictException,
  );
});

test('export-management repository fails closed when uninitialized and RAG mapper projects items', async () => {
  await assert.rejects(() => new SuperadminExportManagementStoreRepository(undefined).listAsync({}), /DataSource is not initialized/);
  const rag = SuperadminExportManagementRagMapper.toRagDocument([{ id: 'job-1', dataset: 'INVOICES', format: 'CSV', status: 'QUEUED', libraryId: null }]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});
