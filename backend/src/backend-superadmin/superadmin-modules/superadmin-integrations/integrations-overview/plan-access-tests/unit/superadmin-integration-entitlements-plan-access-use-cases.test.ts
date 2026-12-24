// RESPONSIBILITY: Behavioral unit tests for superadmin-integration-entitlements-plan-access using SQL-backed FakeDataSource.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminIntegrationEntitlementsPlanAccessRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-mappers/superadmin-integration-entitlements-plan-access-rag.mapper.js';
import { SuperadminIntegrationEntitlementsPlanAccessReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.js';
import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.integration_entitlements.view', 'superadmin.integration_entitlements.manage'],
};

function createEntitlementsSqlFakeDataSource() {
  const rows = new Map<string, Record<string, unknown>>();
  let auditWrites = 0;
  let outboxWrites = 0;

  const execQuery = async (sql: string, params: unknown[] = []): Promise<unknown[]> => {
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditWrites += 1;
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outboxWrites += 1;
      return [];
    }
    if (sql.includes('INSERT INTO public.superadmin_integration_entitlements_records')) {
      const id = String(params[0]);
      const row = {
        plan_code: params[1],
        provider_key: params[2],
        allowed: Boolean(params[3]),
        updated_at: '2026-12-16T00:00:00.000Z',
      };
      rows.set(id, row);
      return [row];
    }
    if (sql.includes('FROM public.superadmin_integration_entitlements_records')) {
      let items = Array.from(rows.values());
      let idx = 0;
      if (sql.includes('plan_code = $')) {
        const planCode = String(params[idx++]);
        items = items.filter((r) => r.plan_code === planCode);
      }
      if (sql.includes('provider_key = $')) {
        const providerKey = String(params[idx++]);
        items = items.filter((r) => r.provider_key === providerKey);
      }
      if (sql.includes('allowed = $')) {
        const allowed = Boolean(params[idx++]);
        items = items.filter((r) => r.allowed === allowed);
      }
      return items;
    }
    return [];
  };

  const ds = {
    isInitialized: true,
    query: execQuery,
    transaction: async <T>(work: (manager: { query: typeof execQuery }) => Promise<T>) => work({ query: execQuery }),
  } as unknown as DataSource;

  return { ds, getAuditWrites: () => auditWrites, getOutboxWrites: () => outboxWrites };
}

test('integration-entitlements-plan-access upserts, filters, and lists plan entitlements in PostgreSQL with audit/outbox', async () => {
  const fake = createEntitlementsSqlFakeDataSource();
  const repo = new SuperadminIntegrationEntitlementsPlanAccessReadRepository(fake.ds);
  const service = new SuperadminIntegrationEntitlementsPlanAccessService(repo);

  const res = await service.upsert(fullActor, {
    planCode: 'ENTERPRISE',
    providerKey: 'STRIPE',
    allowed: true,
  });
  assert.equal(res.allowed, true);
  assert.equal((await service.list(fullActor)).total, 1);
  assert.equal((await service.list(fullActor, { planCode: 'STARTER' })).total, 0);
  assert.equal(fake.getAuditWrites(), 1);
  assert.equal(fake.getOutboxWrites(), 1);

  const rag = SuperadminIntegrationEntitlementsPlanAccessRagMapper.toRagDocument([res]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});

test('integration-entitlements-plan-access fails closed when DataSource is uninitialized and enforces RBAC', async () => {
  const uninitRepo = new SuperadminIntegrationEntitlementsPlanAccessReadRepository(undefined);
  await assert.rejects(() => uninitRepo.findAllAsync(), /not initialized/i);

  const fake = createEntitlementsSqlFakeDataSource();
  const repo = new SuperadminIntegrationEntitlementsPlanAccessReadRepository(fake.ds);
  const service = new SuperadminIntegrationEntitlementsPlanAccessService(repo);

  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
  await assert.rejects(
    () => service.upsert(fullActor, { planCode: 'INVALID', providerKey: 'STRIPE', allowed: true }),
    /VALIDATION_FAILED|Invalid/,
  );
});
