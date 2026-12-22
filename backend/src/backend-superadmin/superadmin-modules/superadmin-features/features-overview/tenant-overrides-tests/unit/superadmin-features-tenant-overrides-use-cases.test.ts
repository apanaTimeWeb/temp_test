// RESPONSIBILITY: Behavioral unit tests for superadmin-features-tenant-overrides.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-controllers/superadmin-features-tenant-overrides-query.controller.js';
import {
  SuperadminTenantOverridesConflictException,
  SuperadminTenantOverridesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-exceptions/superadmin-features-tenant-overrides-exceptions.js';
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
  id: string; tenant_id: string; tenant_name: string; branch_id: string | null; branch_name: string | null;
  portal_scope?: TenantModuleOverrideRecord['portalScope'];
  module_id: string; module_name: string; override_status: TenantModuleOverrideRecord['overrideStatus'];
  reason: string; updated_by: string; expires_at: string | null; updated_at: string; deleted_at: string | null;
}

function createFakeOverridesDataSource() {
  const rows = new Map<string, FakeOverrideRow>();
  const auditLogs: Record<string, unknown>[] = [];
  const outboxEvents: Record<string, unknown>[] = [];
  const queries: string[] = [];
  let nextError: (Error & { code?: string }) | null = null;
  let simulateSoftDeletedConflict = false;

  async function query(sql: string, params: unknown[] = []) {
    queries.push(sql);
    if (nextError) { const e = nextError; nextError = null; throw e; }
    if (sql.includes('UPDATE public.superadmin_features_tenant_overrides_records') && sql.includes('module_id = $3')) {
      for (const row of rows.values()) {
        if (!row.deleted_at && row.tenant_id === String(params[0]) && (row.branch_id ?? '') === String(params[1]) && row.module_id === String(params[2]) && row.id !== String(params[3]) && (row.portal_scope ?? 'BOTH') === String(params[4] ?? 'BOTH')) {
          row.deleted_at = '2026-12-15T00:00:00.000Z';
        }
      }
      return [];
    }
    if (sql.includes('INSERT INTO public.superadmin_features_tenant_overrides_records')) {
      if (simulateSoftDeletedConflict) return [];
      const id = String(params[0]);
      rows.set(id, {
        id, tenant_id: String(params[1]), tenant_name: String(params[2]),
        branch_id: (params[3] as string | null) ?? null, branch_name: (params[4] as string | null) ?? null,
        module_id: String(params[5]), module_name: String(params[6]),
        override_status: String(params[7]) as TenantModuleOverrideRecord['overrideStatus'],
        reason: String(params[8]), updated_by: String(params[9]),
        expires_at: (params[10] as string | null) ?? null,
        portal_scope: (String(params[11] ?? 'BOTH') as TenantModuleOverrideRecord['portalScope']),
        updated_at: '2026-12-16T00:00:00.000Z', deleted_at: null,
      });
      return [{ id }];
    }
    if (sql.includes('SET deleted_at = NOW()') && sql.includes('RETURNING id, tenant_id')) {
      const found = rows.get(String(params[0]));
      if (!found || found.deleted_at) return [];
      found.deleted_at = '2026-12-15T00:00:00.000Z';
      return [{ id: found.id, tenant_id: found.tenant_id }];
    }
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditLogs.push({ id: params[0], operation: params[3], resourceId: params[4], hasTextCast: sql.includes('$5::text') });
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
    queries,
    failNext(code: string) { const e = new Error(`Simulated ${code}`) as Error & { code?: string }; e.code = code; nextError = e; },
    setSoftDeletedConflict(v: boolean) { simulateSoftDeletedConflict = v; },
    query,
    async transaction<T>(fn: (manager: { query: typeof query }) => Promise<T>): Promise<T> { return fn({ query }); },
  };
}

test('features-tenant-overrides saves, lists, and deletes with canonical events, $5::text audit cast, and soft-delete guard', async () => {
  const fakeDs = createFakeOverridesDataSource();
  const repo = new SuperadminFeaturesTenantOverridesSearchRepository(fakeDs as unknown as DataSource);
  const service = new SuperadminFeaturesTenantOverridesQueryService(repo);
  const controller = new SuperadminFeaturesTenantOverridesQueryController(service);

  const saved = await service.save(fullActor, {
    tenantId: '00000000-0000-4000-8000-000000000010', tenantName: 'Takshila Central Library',
    moduleId: 'mod_attendance', moduleName: 'Attendance & Biometrics',
    overrideStatus: 'Force_Enabled', reason: 'Pilot enterprise hardware trial',
  });
  assert.equal(saved.overrideStatus, 'Force_Enabled');
  assert.equal(fakeDs.auditLogs[0]?.hasTextCast, true);
  assert.equal(fakeDs.outboxEvents[0]?.eventType, 'FEATURES.TENANT_OVERRIDE.SAVED');

  const listed = await service.list(fullActor, '00000000-0000-4000-8000-000000000010');
  assert.equal(listed.total, 1);
  assert.ok(fakeDs.queries.some((q) => q.includes('ORDER BY updated_at DESC, id DESC LIMIT 200')));

  const rag = SuperadminFeaturesTenantOverridesRagMapper.toRagDocument(listed.items as unknown as readonly Record<string, unknown>[]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 1);

  await assert.rejects(
    () => controller.list({ user: { actorId: fullActor.actorId, roleId: 'SUPERADMIN', permissions: fullActor.permissions } }, undefined, 'xml'),
    SuperadminTenantOverridesValidationException,
  );

  fakeDs.setSoftDeletedConflict(true);
  await assert.rejects(() => repo.saveAsync(saved, { actorId: fullActor.actorId, actorRole: 'SUPERADMIN' }), SuperadminTenantOverridesConflictException);
  fakeDs.setSoftDeletedConflict(false);

  const deleted = await service.remove(fullActor, saved.id);
  assert.equal(deleted.deleted, true);
  assert.equal(fakeDs.outboxEvents[1]?.eventType, 'FEATURES.TENANT_OVERRIDE.DELETED');
  assert.equal((await service.list(fullActor, '00000000-0000-4000-8000-000000000010')).total, 0);
});

test('features-tenant-overrides fails closed, maps PG 23505/22P02, and validates ids/authz', async () => {
  const uninitRepo = new SuperadminFeaturesTenantOverridesSearchRepository(undefined);
  await assert.rejects(() => uninitRepo.listAsync(), /not initialized/i);

  const fakeDs = createFakeOverridesDataSource();
  const repo = new SuperadminFeaturesTenantOverridesSearchRepository(fakeDs as unknown as DataSource);
  const service = new SuperadminFeaturesTenantOverridesQueryService(repo);

  fakeDs.failNext('23505');
  await assert.rejects(() => repo.listAsync(), SuperadminTenantOverridesConflictException);
  fakeDs.failNext('22P02');
  await assert.rejects(() => repo.findByIdAsync('bad'), SuperadminTenantOverridesValidationException);

  await assert.rejects(() => service.list(fullActor, '   '), /non-empty/i);
  await assert.rejects(() => service.remove(fullActor, '   '), /non-empty/i);
  await assert.rejects(() => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }), /FORBIDDEN/);
});

test('features-tenant-overrides isolates ADMIN vs MANAGER portalScope and blocks Force_Disabled on CORE modules', async () => {
  const fakeDs = createFakeOverridesDataSource();
  const repo = new SuperadminFeaturesTenantOverridesSearchRepository(fakeDs as unknown as DataSource);
  const service = new SuperadminFeaturesTenantOverridesQueryService(repo);
  const tenantId = '00000000-0000-4000-8000-000000000010';

  const adminOv = await service.save(fullActor, {
    tenantId, tenantName: 'Sharma Study Library', portalScope: 'ADMIN',
    moduleId: 'mod_accounts', moduleName: 'Accounts', overrideStatus: 'Force_Enabled', reason: 'Admin needs reports',
  });
  const mgrOv = await service.save(fullActor, {
    tenantId, tenantName: 'Sharma Study Library', portalScope: 'MANAGER',
    moduleId: 'mod_accounts', moduleName: 'Accounts', overrideStatus: 'Force_Disabled', reason: 'Hide expenses from manager',
  });
  const list = await service.list(fullActor, tenantId);
  assert.equal(list.total, 2);
  assert.ok(list.items.some((i) => i.id === adminOv.id && i.portalScope === 'ADMIN'));
  assert.ok(list.items.some((i) => i.id === mgrOv.id && i.portalScope === 'MANAGER'));

  await assert.rejects(
    () =>
      service.save(fullActor, {
        tenantId, tenantName: 'Sharma Study Library',
        moduleId: 'admin:settings-security', moduleName: 'Security & Sessions',
        overrideStatus: 'Force_Disabled', reason: 'Attempt to lock out owner',
      }),
    SuperadminTenantOverridesConflictException,
  );
});
