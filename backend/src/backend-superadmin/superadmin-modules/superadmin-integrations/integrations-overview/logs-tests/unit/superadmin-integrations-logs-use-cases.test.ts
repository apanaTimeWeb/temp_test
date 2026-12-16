// RESPONSIBILITY: Behavioral unit tests for superadmin-integrations-logs against SQL DataSource.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminIntegrationsLogsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-mappers/superadmin-integrations-logs-rag.mapper.js';
import { SuperadminIntegrationsLogsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-repositories/superadmin-integrations-logs-store.repository.js';
import { SuperadminIntegrationsLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-services/superadmin-integrations-logs.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.integrations.logs.view'],
};

function createLogsSqlFakeDataSource() {
  const rows = [
    {
      id: 'log-1',
      provider_key: 'RAZORPAY',
      status_code: 200,
      latency_ms: 42,
      occurred_at: '2026-12-13T10:00:00.000Z',
      category: 'payment',
      direction: 'outbound',
      method: 'POST',
      endpoint: '/v1/orders',
      request_id: 'req-1',
      request_payload: { amount: 500 },
      response_payload: { id: 'ord_1' },
    },
    {
      id: 'log-2',
      provider_key: 'STRIPE',
      status_code: 502,
      latency_ms: 120,
      occurred_at: '2026-12-13T10:01:00.000Z',
      category: 'payment',
      direction: 'outbound',
      method: 'POST',
      endpoint: '/v1/charges',
      request_id: 'req-2',
      request_payload: { amount: 900 },
      response_payload: { error: 'bad_gateway' },
    },
  ];

  return {
    isInitialized: true,
    query: async (sql: string, params: unknown[] = []) => {
      if (sql.includes('AND id = $1')) {
        const found = rows.find((r) => r.id === String(params[0]));
        return found ? [found] : [];
      }
      let filtered = [...rows];
      let idx = 0;
      if (sql.includes('provider_key = $')) {
        const providerKey = String(params[idx++]);
        filtered = filtered.filter((r) => r.provider_key === providerKey);
      }
      if (sql.includes('status_code = $')) {
        const statusCode = Number(params[idx++]);
        filtered = filtered.filter((r) => r.status_code === statusCode);
      }
      if (sql.includes('COUNT(*)')) {
        return [{ total: filtered.length }];
      }
      return filtered;
    },
  } as unknown as DataSource;
}

test('integrations-logs lists, filters, gets log by id, and emits RAG document via parameterized SQL', async () => {
  const repo = new SuperadminIntegrationsLogsStoreRepository(createLogsSqlFakeDataSource());
  const service = new SuperadminIntegrationsLogsService(repo);

  const listAll = await service.list(fullActor, {});
  assert.equal(listAll.total, 2);

  const filtered = await service.list(fullActor, { providerKey: 'STRIPE', statusCode: 502 });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0]?.id, 'log-2');
  assert.equal(filtered.items[0]?.endpoint, '/v1/charges');

  const single = await service.getById(fullActor, 'log-1');
  assert.equal(single.providerKey, 'RAZORPAY');
  assert.equal(single.requestId, 'req-1');

  const rag = SuperadminIntegrationsLogsRagMapper.toRagDocument(listAll.items);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 2);
});

test('integrations-logs fails closed on uninitialized DataSource, enforces RBAC, and returns 404 for unknown logId', async () => {
  const uninitRepo = new SuperadminIntegrationsLogsStoreRepository(undefined);
  await assert.rejects(() => uninitRepo.listAsync(), /not initialized/i);

  const repo = new SuperadminIntegrationsLogsStoreRepository(createLogsSqlFakeDataSource());
  const service = new SuperadminIntegrationsLogsService(repo);

  await assert.rejects(() => service.getById(fullActor, 'missing-log'), /was not found/i);
  await assert.rejects(() => service.getById(fullActor, '   '), /non-empty/i);
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});
