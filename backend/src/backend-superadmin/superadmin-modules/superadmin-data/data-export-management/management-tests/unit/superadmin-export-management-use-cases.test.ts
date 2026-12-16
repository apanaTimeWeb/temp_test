// RESPONSIBILITY: Behavioral unit tests for superadmin-export-management.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminExportManagementRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-mappers/superadmin-export-management-rag.mapper.js';
import { SuperadminExportManagementStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store.repository.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-services/superadmin-export-management.service.js';

const fullActor = {
  actorId: '00000000-0000-4000-8000-000000000010',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.export.view', 'superadmin.export.create', 'superadmin.export.cancel'],
};

function createFakeDataSource() {
  const jobs = new Map<string, Record<string, unknown>>();
  return {
    isInitialized: true,
    calls: [] as string[],
    async query(sql: string, params: unknown[] = []) {
      this.calls.push(sql);
      if (sql.includes('INSERT INTO public.superadmin_export_management_jobs')) {
        const row = {
          id: params[0],
          dataset: params[1],
          scope: params[2],
          format: params[3],
          status: params[4],
          library_id: params[5],
          branch_id: params[6],
          metadata: typeof params[7] === 'string' ? JSON.parse(params[7]) : params[7],
          requested_by: params[8],
          reason: params[9],
          artifact_ref: null,
          sha256_checksum: null,
          size_bytes: null,
          created_at: '2026-12-13T10:00:00.000Z',
          updated_at: '2026-12-13T10:00:00.000Z',
        };
        jobs.set(String(params[0]), row);
        return [row];
      }
      if (sql.includes('SELECT COUNT(*)::bigint AS total FROM public.superadmin_export_management_jobs')) {
        return [{ total: jobs.size }];
      }
      if (sql.includes('FROM public.superadmin_export_management_jobs') && sql.includes('ORDER BY j.created_at DESC')) {
        return Array.from(jobs.values());
      }
      if (sql.includes("SET status = 'CANCELLED'")) {
        const found = jobs.get(String(params[0]));
        if (!found || (found.status !== 'QUEUED' && found.status !== 'PROCESSING')) {
          return [];
        }
        const updated = { ...found, status: 'CANCELLED', updated_at: '2026-12-13T10:01:00.000Z' };
        jobs.set(String(params[0]), updated);
        return [updated];
      }
      if (sql.includes('WHERE j.id = $1') || sql.includes('WHERE id = $1')) {
        const found = jobs.get(String(params[0]));
        return found ? [found] : [];
      }
      if (sql.includes('COUNT(*) FILTER')) {
        return [{ total_jobs: 1, queued_jobs: 1, processing_jobs: 0, ready_jobs: 0, cancelled_jobs: 0, failed_jobs: 0 }];
      }
      if (sql.includes('FROM public.libraries')) {
        return [{ library_id: '00000000-0000-4000-8000-000000000001', name: 'Central Library', status: 'ACTIVE' }];
      }
      if (sql.includes('FROM public.branches')) {
        return [
          {
            branch_id: '00000000-0000-4000-8000-000000000002',
            library_id: '00000000-0000-4000-8000-000000000001',
            name: 'Main Branch',
            status: 'ACTIVE',
          },
        ];
      }
      return [];
    },
  };
}

test('export-management requests export job (QUEUED), lists jobs, cancels, and enforces download readiness', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminExportManagementStoreRepository(ds as never);
  const service = new SuperadminExportManagementService(repo);

  const job = await service.requestExport(fullActor, { dataset: 'INVOICES', format: 'CSV' });
  assert.equal(job.status, 'QUEUED');
  assert.equal(job.dataset, 'INVOICES');

  const listResult = await service.list(fullActor, {});
  assert.equal(listResult.total, 1);
  assert.equal(listResult.items[0]?.id, job.id);

  await assert.rejects(() => service.downloadJob(fullActor, job.id), /ready for download/i);

  const cancelled = await service.cancelExport(fullActor, job.id);
  assert.equal(cancelled.status, 'CANCELLED');

  const branchJob = await service.requestExport(fullActor, {
    scope: 'BRANCH',
    tenantId: '00000000-0000-4000-8000-000000000001',
    branchId: '00000000-0000-4000-8000-000000000002',
    format: 'ENCRYPTED_ZIP',
    entities: ['catalogs', 'patrons'],
    reason: 'Branch compliance export',
  });
  assert.equal(branchJob.scope, 'BRANCH');
  assert.equal(branchJob.format, 'ENCRYPTED_ZIP');
  assert.deepEqual(branchJob.entities, ['catalogs', 'patrons']);

  await assert.rejects(() => service.cancelExport(fullActor, job.id), /cannot be cancelled/i);
});

test('export-management enforces RBAC, UUID validation, overview, and tenant/branch lookups', async () => {
  const ds = createFakeDataSource();
  const repo = new SuperadminExportManagementStoreRepository(ds as never);
  const service = new SuperadminExportManagementService(repo);

  await assert.rejects(
    () => service.requestExport({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }, { dataset: 'INVOICES', format: 'CSV' }),
    /EXPORT\.MANAGEMENT\.FORBIDDEN|FORBIDDEN/,
  );

  await assert.rejects(() => service.cancelExport(fullActor, 'not-a-uuid'), /valid UUID/);

  const overview = await service.getOverview(fullActor);
  assert.equal(overview.queuedJobs, 1);

  const tenants = await service.listTenants(fullActor);
  assert.equal(tenants.total, 1);

  const branches = await service.listBranches(fullActor, '00000000-0000-4000-8000-000000000001');
  assert.equal(branches.total, 1);
});

test('export-management repository fails closed when DataSource is uninitialized and RAG mapper projects items', async () => {
  const uninitializedRepo = new SuperadminExportManagementStoreRepository(undefined);
  await assert.rejects(() => uninitializedRepo.listAsync({}), /DataSource is not initialized/);

  const rag = SuperadminExportManagementRagMapper.toRagDocument([
    { id: 'job-1', dataset: 'INVOICES', format: 'CSV', status: 'QUEUED', libraryId: null },
  ]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});
