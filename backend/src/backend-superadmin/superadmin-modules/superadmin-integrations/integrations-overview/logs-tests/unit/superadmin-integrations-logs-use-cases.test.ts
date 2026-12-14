// RESPONSIBILITY: Behavioral unit tests for superadmin-integrations-logs.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminIntegrationsLogsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-mappers/superadmin-integrations-logs-rag.mapper.js';
import { SuperadminIntegrationsLogsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-repositories/superadmin-integrations-logs-store.repository.js';
import { SuperadminIntegrationsLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-services/superadmin-integrations-logs.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.integrations.logs.view'],
};

test('integrations-logs lists, filters, gets log by id, and emits RAG document', async () => {
  const repo = new SuperadminIntegrationsLogsStoreRepository();
  const service = new SuperadminIntegrationsLogsService(repo);
  service.seed([
    {
      id: 'log-1',
      providerKey: 'RAZORPAY',
      statusCode: 200,
      latencyMs: 42,
      occurredAt: '2026-12-13T10:00:00.000Z',
    },
    {
      id: 'log-2',
      providerKey: 'STRIPE',
      statusCode: 502,
      latencyMs: 120,
      occurredAt: '2026-12-13T10:01:00.000Z',
    },
  ]);

  const listAll = await service.list(fullActor, {});
  assert.equal(listAll.total, 2);

  const filtered = await service.list(fullActor, { providerKey: 'STRIPE', statusCode: 502 });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0]?.id, 'log-2');

  const single = await service.getById(fullActor, 'log-1');
  assert.equal(single.providerKey, 'RAZORPAY');

  const rag = SuperadminIntegrationsLogsRagMapper.toRagDocument(listAll.items);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 2);
});

test('integrations-logs fails closed on uninitialized DataSource, enforces RBAC, and returns 404 for unknown logId', async () => {
  const unseededRepo = new SuperadminIntegrationsLogsStoreRepository(undefined);
  await assert.rejects(() => unseededRepo.listAsync(), /not initialized/i);

  const seededRepo = new SuperadminIntegrationsLogsStoreRepository();
  seededRepo.seed([]);
  const service = new SuperadminIntegrationsLogsService(seededRepo);

  await assert.rejects(() => service.getById(fullActor, 'missing-log'), /was not found/i);
  await assert.rejects(() => service.getById(fullActor, '   '), /non-empty/i);
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});
