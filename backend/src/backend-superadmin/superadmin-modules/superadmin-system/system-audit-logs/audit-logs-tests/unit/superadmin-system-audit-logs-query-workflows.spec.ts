// RESPONSIBILITY: Unit tests for superadmin-system-audit-logs query workflows, RAG mapping, and fail-closed repository behavior.

import test from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource } from 'typeorm';

import { SystemAuditLogsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-exceptions/superadmin-system-audit-logs-exceptions.js';
import {
  SuperadminSystemAuditLogsStoreRepository,
  type SystemAuditLogRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-repositories/superadmin-system-audit-logs-store.repository.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.system.audit_logs.view'],
};

const SAMPLE_LOGS: SystemAuditLogRecord[] = [
  {
    id: 'log-1',
    actorId: 'actor-1',
    action: 'TENANT_SUSPENDED',
    occurredAt: '2026-12-10T10:00:00Z',
    outcome: 'SUCCESS',
    resourceType: 'LIBRARY',
    resourceId: 'lib-1',
    libraryId: 'lib-1',
    detail: 'Suspended overdue tenant',
  },
  {
    id: 'log-2',
    actorId: 'actor-2',
    action: 'PLAN_UPDATED',
    occurredAt: '2026-12-11T12:00:00Z',
    outcome: 'SUCCESS',
    resourceType: 'PLAN',
    resourceId: 'plan-pro',
    libraryId: null,
    detail: 'Updated Pro tier pricing',
  },
];

test('list returns filtered and paginated seeded audit logs', async () => {
  const service = new SuperadminSystemAuditLogsService();
  service.seed(SAMPLE_LOGS);

  const all = await service.list(AUTHORIZED_ACTOR);
  assert.equal('items' in all, true);
  if ('items' in all) {
    assert.equal(all.total, 2);
    assert.equal(all.items.length, 2);
  }

  const filtered = await service.list(AUTHORIZED_ACTOR, {
    action: 'TENANT_SUSPENDED',
    libraryId: 'lib-1',
    page: 1,
    limit: 10,
  });
  assert.equal('items' in filtered, true);
  if ('items' in filtered) {
    assert.equal(filtered.total, 1);
    assert.equal(filtered.items[0]?.id, 'log-1');
  }
});

test('list supports ?format=rag response formatting', async () => {
  const service = new SuperadminSystemAuditLogsService();
  service.seed(SAMPLE_LOGS);

  const rag = await service.list(AUTHORIZED_ACTOR, { format: 'rag', search: 'pricing' });
  assert.equal('chunks' in rag, true);
  if ('chunks' in rag) {
    assert.equal(rag.format, 'rag');
    assert.equal(rag.total, 1);
    assert.equal(rag.chunks[0]?.id, 'system-audit-log:log-2');
    assert.match(rag.chunks[0]?.text ?? '', /PLAN_UPDATED/);
  }
});

test('list rejects actors without superadmin.system.audit_logs.view permission', async () => {
  const service = new SuperadminSystemAuditLogsService();
  service.seed(SAMPLE_LOGS);

  await assert.rejects(
    () =>
      service.list({
        actorId: 'user-1',
        roleId: 'ADMIN',
        permissions: [],
      }),
    (err: unknown) => err instanceof Error,
  );
});

test('repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminSystemAuditLogsStoreRepository(undefined);
  await assert.rejects(
    () => repo.listPaginated(),
    (err: unknown) =>
      err instanceof SystemAuditLogsInternalException &&
      err.code === 'SYSTEM_AUDIT_LOGS_DATASOURCE_UNAVAILABLE',
  );
});

test('repository fails closed when PostgreSQL query throws', async () => {
  const failingDataSource = {
    isInitialized: true,
    query: async () => {
      throw new Error('connection reset');
    },
  } as unknown as DataSource;

  const repo = new SuperadminSystemAuditLogsStoreRepository(failingDataSource);
  await assert.rejects(
    () => repo.listPaginated(),
    (err: unknown) =>
      err instanceof SystemAuditLogsInternalException && err.code === 'SYSTEM_AUDIT_LOGS_QUERY_FAILED',
  );
});

test('repository queries public.audit_logs with parameterized filters and count', async () => {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const mockDataSource = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) {
        return [{ total: 1 }];
      }
      return [SAMPLE_LOGS[0]];
    },
  } as unknown as DataSource;

  const repo = new SuperadminSystemAuditLogsStoreRepository(mockDataSource);
  const res = await repo.listPaginated({
    action: 'TENANT_SUSPENDED',
    libraryId: 'lib-1',
    page: 2,
    limit: 25,
  });

  assert.equal(res.total, 1);
  assert.equal(res.page, 2);
  assert.equal(res.limit, 25);
  assert.equal(res.items.length, 1);
  assert.equal(calls.length, 2);
  assert.match(calls[0].sql, /FROM public\.audit_logs/);
  assert.deepEqual(calls[0].params, ['TENANT_SUSPENDED', 'lib-1']);
  assert.deepEqual(calls[1].params, ['TENANT_SUSPENDED', 'lib-1', 25, 25]);
});
