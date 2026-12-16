// RESPONSIBILITY: Behavioral unit tests for superadmin-features-tenant-overrides.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-mappers/superadmin-features-tenant-overrides-rag.mapper.js';
import { SuperadminFeaturesTenantOverridesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';
import type { TenantModuleOverrideRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

const fullActor = {
  actorId: '00000000-0000-4000-8000-000000000031',
  roleId: 'SUPERADMIN',
  permissions: Object.values(SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS),
};

interface FakeOverrideRow {
  id: string;
  tenant_id: string;
  tenant_name: string;
  branch_id: string | null;
  branch_name: string | null;
  module_id: string;
  module_name: string;
  override_status: TenantModuleOverrideRecord['overrideStatus'];
  reason: string;
  updated_by: string;
  expires_at: string | null;
  updated_at: string;
  deleted_at: string | null;
}

function createFakeOverridesDataSource() {
  const rows = new Map<string, FakeOverrideRow>();
  const auditLogs: Record<string, unknown>[] = [];
  const outboxEvents: Record<string, unknown>[] = [];

  async function query(sql: string, params: unknown[] = []) {
    if (sql.includes('UPDATE public.superadmin_features_tenant_overrides_records') && sql.includes('module_id = $3')) {
      const tenantId = String(params[0]);
      const branchId = String(params[1]);
      const moduleId = String(params[2]);
      const keepId = String(params[3]);
      for (const row of rows.values()) {
        if (
          !row.deleted_at &&
          row.tenant_id === tenantId &&
          (row.branch_id ?? '') === branchId &&
          row.module_id === moduleId &&
          row.id !== keepId
        ) {
          row.deleted_at = '2026-12-15T00:00:00.000Z';
        }
      }
      return [];
    }
    if (sql.includes('INSERT INTO public.superadmin_features_tenant_overrides_records')) {
      const id = String(params[0]);
      const tenantId = String(params[1]);
      rows.set(id, {
        id,
        tenant_id: tenantId,
        tenant_name: String(params[2]),
        branch_id: (params[3] as string | null) ?? null,
        branch_name: (params[4] as string | null) ?? null,
        module_id: String(params[5]),
        module_name: String(params[6]),
        override_status: String(params[7]) as TenantModuleOverrideRecord['overrideStatus'],
        reason: String(params[8]),
        updated_by: String(params[9]),
        expires_at: (params[10] as string | null) ?? null,
        updated_at: '2026-12-16T00:00:00.000Z',
        deleted_at: null,
      });
      return [];
    }
    if (sql.includes('SET deleted_at = NOW()') && sql.includes('RETURNING id, tenant_id')) {
      const found = rows.get(String(params[0]));
      if (!found || found.deleted_at) return [];
      found.deleted_at = '2026-12-15T00:00:00.000Z';
      return [{ id: found.id, tenant_id: found.tenant_id }];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ id: params[0], operation: params[3], resourceId: params[4] });
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outboxEvents.push({ id: params[0], eventType: params[2], aggregateId: params[3] });
      return [];
    }
    if (sql.includes('FROM public.superadmin_features_tenant_overrides_records')) {
      const tenantId = params.length === 1 && sql.includes('tenant_id = $1') ? String(params[0]) : undefined;
      return Array.from(rows.values()).filter((r) => !r.deleted_at && (!tenantId || r.tenant_id === tenantId));
    }
    return [];
  }

  return {
    isInitialized: true,
    auditLogs,
    outboxEvents,
    query,
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> {
      return fn({ query });
    },
  };
}

test('features-tenant-overrides saves, lists, and deletes overrides in PostgreSQL with audit/outbox and authz', async () => {
  const fakeDs = createFakeOverridesDataSource();
  const repo = new SuperadminFeaturesTenantOverridesSearchRepository(fakeDs as unknown as DataSource);
  const service = new SuperadminFeaturesTenantOverridesQueryService(repo);

  const saved = await service.save(fullActor, {
    tenantId: '00000000-0000-4000-8000-000000000010',
    tenantName: 'Takshila Central Library',
    moduleId: 'mod_attendance',
    moduleName: 'Attendance & Biometrics',
    overrideStatus: 'Force_Enabled',
    reason: 'Pilot enterprise hardware trial',
  });
  assert.equal(saved.overrideStatus, 'Force_Enabled');
  assert.equal(fakeDs.auditLogs.length, 1);
  assert.equal(fakeDs.outboxEvents.length, 1);

  const listed = await service.list(fullActor, '00000000-0000-4000-8000-000000000010');
  assert.equal(listed.total, 1);

  const rag = SuperadminFeaturesTenantOverridesRagMapper.toRagDocument(
    listed.items as unknown as readonly Record<string, unknown>[],
  );
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 1);

  const deleted = await service.remove(fullActor, saved.id);
  assert.equal(deleted.deleted, true);
  assert.equal(fakeDs.auditLogs.length, 2);
  assert.equal(fakeDs.outboxEvents.length, 2);
  assert.equal((await service.list(fullActor, '00000000-0000-4000-8000-000000000010')).total, 0);
});

test('features-tenant-overrides fails closed when DataSource is uninitialized and validates ids', async () => {
  const uninitRepo = new SuperadminFeaturesTenantOverridesSearchRepository(undefined);
  await assert.rejects(() => uninitRepo.listAsync(), /not initialized/i);

  const fakeDs = createFakeOverridesDataSource();
  const repo = new SuperadminFeaturesTenantOverridesSearchRepository(fakeDs as unknown as DataSource);
  const service = new SuperadminFeaturesTenantOverridesQueryService(repo);

  await assert.rejects(() => service.list(fullActor, '   '), /non-empty/i);
  await assert.rejects(() => service.remove(fullActor, '   '), /non-empty/i);
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});
