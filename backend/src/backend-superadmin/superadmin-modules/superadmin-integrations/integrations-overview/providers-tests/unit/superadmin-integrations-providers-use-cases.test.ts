// RESPONSIBILITY: Behavioral unit tests for superadmin-integrations-providers using SQL-backed FakeDataSource.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminIntegrationsProvidersRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-mappers/superadmin-integrations-providers-rag.mapper.js';
import { SuperadminIntegrationsProvidersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-repositories/superadmin-integrations-providers-read.repository.js';
import { SuperadminIntegrationsProvidersService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-services/superadmin-integrations-providers.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.integrations.providers.view', 'superadmin.integrations.providers.manage'],
};

function createProvidersSqlFakeDataSource() {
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
    if (sql.includes('INSERT INTO public.superadmin_integrations_providers_records')) {
      const key = String(params[0]);
      const row = {
        provider_key: key,
        enabled: Boolean(params[1]),
        environment: params[2],
        name: params[3],
        category: params[4],
        credentials_masked: params[5] ? JSON.parse(String(params[5])) : null,
        notes: params[6],
        updated_at: '2026-12-16T00:00:00.000Z',
      };
      rows.set(key, row);
      return [row];
    }
    if (sql.includes('AND provider_key = $1')) {
      const found = rows.get(String(params[0]));
      return found ? [found] : [];
    }
    if (sql.includes('FROM public.superadmin_integrations_providers_records')) {
      return Array.from(rows.values());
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

test('integrations-providers configures with masked secrets, lists, toggles, and tests persisted providers with authz', async () => {
  const fake = createProvidersSqlFakeDataSource();
  const repo = new SuperadminIntegrationsProvidersReadRepository(fake.ds);
  const service = new SuperadminIntegrationsProvidersService(repo);

  const res = await service.configure(fullActor, {
    providerKey: 'RAZORPAY',
    enabled: true,
    environment: 'PRODUCTION',
    credentials: { apiKey: 'rzp_live_1234567890abcd' },
    notes: 'Primary INR checkout',
  });
  assert.equal(res.enabled, true);
  assert.equal(res.credentialsMasked?.apiKey, '••••••••••••abcd');
  assert.equal(res.notes, 'Primary INR checkout');
  assert.equal((await service.list(fullActor)).total, 1);

  const byId = await service.getById(fullActor, 'gw_razorpay');
  assert.equal(byId.providerKey, 'RAZORPAY');

  const testResult = await service.testGateway(fullActor, 'RAZORPAY');
  assert.equal(testResult.status, 'CONFIGURED_READY');

  const toggled = await service.toggleById(fullActor, 'RAZORPAY', { enabled: false });
  assert.equal(toggled.enabled, false);
  assert.equal(fake.getAuditWrites(), 2);
  assert.equal(fake.getOutboxWrites(), 2);

  const testDisabled = await service.testGateway(fullActor, 'RAZORPAY');
  assert.equal(testDisabled.status, 'DISABLED');

  const rag = SuperadminIntegrationsProvidersRagMapper.toRagDocument([toggled]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});

test('integrations-providers fails closed on uninitialized DataSource, path mismatch, and unknown provider', async () => {
  const uninitRepo = new SuperadminIntegrationsProvidersReadRepository(undefined);
  await assert.rejects(() => uninitRepo.findAllAsync(), /not initialized/i);

  const fake = createProvidersSqlFakeDataSource();
  const repo = new SuperadminIntegrationsProvidersReadRepository(fake.ds);
  const service = new SuperadminIntegrationsProvidersService(repo);

  await assert.rejects(() => service.testGateway(fullActor, 'STRIPE'), /not configured/i);
  await assert.rejects(
    () =>
      service.configureById(fullActor, 'STRIPE', {
        providerKey: 'RAZORPAY',
        enabled: true,
        environment: 'PRODUCTION',
      }),
    /does not match/i,
  );
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );

  // Soft-deleted 0-row RETURNING must throw 409 Conflict instead of returning stale input
  const deletedDs = {
    isInitialized: true,
    query: async () => [],
    transaction: async <T>(work: (m: { query: () => Promise<unknown[]> }) => Promise<T>) =>
      work({ query: async () => [] }),
  } as unknown as DataSource;
  const deletedRepo = new SuperadminIntegrationsProvidersReadRepository(deletedDs);
  await assert.rejects(
    () => deletedRepo.saveAsync({ providerKey: 'STRIPE', enabled: true, environment: 'SANDBOX', updatedAt: '2026-12-24T00:00:00.000Z' }),
    /soft-deleted|CONFLICT_DELETED/i,
  );
});
