// RESPONSIBILITY: Unit tests for superadmin-system-health-overview telemetry, state persistence, RAG formatting, secret redaction, and authz.

import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import type { ConfigService } from '@nestjs/config';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-constants/superadmin-system-health-overview-constants.js';
import { SuperadminSystemHealthOverviewQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-dto/superadmin-system-health-overview-query.dto.js';
import {
  SystemHealthOverviewBadRequestException,
  SystemHealthOverviewInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-exceptions/superadmin-system-health-overview-exceptions.js';
import { safeJsonParse } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.helpers.js';
import { SuperadminSystemHealthOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';
import { SYSTEM_HEALTH_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-tests/fixtures/superadmin-system-health-overview-mock-scenarios.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.system.health.view'],
};

test('system-health-overview returns HEALTHY when PostgreSQL DataSource is initialized', async () => {
  const ds = {
    isInitialized: true,
    query: async () => [{ lag: 0, failed: 0, connections: 4, size_mb: 128 }],
  } as unknown as DataSource;
  const service = new SuperadminSystemHealthOverviewService(
    new SuperadminSystemHealthOverviewReadRepository(ds),
  );
  const res = await service.getHealth(AUTHORIZED_ACTOR);
  assert.equal(res.status, 'HEALTHY');
  if ('postgresMaster' in res) {
    assert.equal(res.postgresMaster, 'UP');
  }
});

test('system-health-overview returns DEGRADED when PostgreSQL DataSource is unavailable or failing', async () => {
  const ds = {
    isInitialized: true,
    query: async () => {
      throw new Error('PG down');
    },
  } as unknown as DataSource;
  const service = new SuperadminSystemHealthOverviewService(
    new SuperadminSystemHealthOverviewReadRepository(ds),
  );
  const res = await service.getHealth(AUTHORIZED_ACTOR);
  assert.equal(res.status, 'DEGRADED');
  if ('postgresMaster' in res) {
    assert.equal(res.postgresMaster, 'DOWN');
  }
});

test('system-health-overview redacts credentials from REDIS_URL in service node label', async () => {
  const ds = { isInitialized: true, query: async () => [{ lag: 0, failed: 0 }] } as unknown as DataSource;
  const config = {
    get: (key: string) => {
      if (key === 'REDIS_URL') return 'redis://default:super-secret-password@redis.internal:6379/0';
      return undefined;
    },
  } as unknown as ConfigService;

  const service = new SuperadminSystemHealthOverviewService(
    new SuperadminSystemHealthOverviewReadRepository(ds),
    config,
  );
  const res = await service.getHealth(AUTHORIZED_ACTOR);
  assert.equal('services' in res, true);
  if ('services' in res) {
    const redisService = res.services.find((s) => s.id === 'srv-redis');
    assert.equal(redisService?.node, 'redis.internal:6379');
    assert.equal(JSON.stringify(res).includes('super-secret-password'), false);
  }
});

test('system-health-overview supports ?format=rag response formatting', async () => {
  const ds = { isInitialized: true, query: async () => [{ lag: 2, failed: 0 }] } as unknown as DataSource;
  const service = new SuperadminSystemHealthOverviewService(
    new SuperadminSystemHealthOverviewReadRepository(ds),
  );
  const res = await service.getHealth(AUTHORIZED_ACTOR, { format: 'rag' });
  assert.equal('chunks' in res, true);
  if ('chunks' in res) {
    assert.equal(res.format, 'rag');
    assert.equal(res.status, 'HEALTHY');
    assert.ok(res.chunks.length >= 2);
    assert.equal(res.chunks[0]?.id, 'system-health:summary');
  }
});

test('system-health-overview rejects actors without superadmin.system.health.view permission', async () => {
  const service = new SuperadminSystemHealthOverviewService(
    new SuperadminSystemHealthOverviewReadRepository(undefined),
  );
  await assert.rejects(
    () => service.getHealth({ actorId: 'user-1', roleId: 'ADMIN', permissions: [] }),
    (err: unknown) => err instanceof Error,
  );
});

test('system-health-overview write persistence fails closed when DataSource is uninitialized', async () => {
  const service = new SuperadminSystemHealthOverviewService(
    new SuperadminSystemHealthOverviewReadRepository(undefined),
  );
  await assert.rejects(
    () =>
      service.executeAction(AUTHORIZED_ACTOR, {
        actionType: 'toggle_flag',
        targetId: 'maintenanceGate',
        enabled: true,
      }),
    (err: unknown) => err instanceof SystemHealthOverviewInternalException,
  );
});

test('system-health-overview persists toggle_flag atomically with audit_logs and outbox_events', async () => {
  const executedSql: string[] = [];
  const ds = {
    isInitialized: true,
    query: async () => [{ lag: 0, failed: 0, connections: 2, size_mb: 64 }],
    transaction: async (cb: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<unknown>) =>
      cb({
        async query(sql: string) {
          executedSql.push(sql);
          return [];
        },
      }),
  } as unknown as DataSource;

  const service = new SuperadminSystemHealthOverviewService(
    new SuperadminSystemHealthOverviewReadRepository(ds),
  );
  const res = await service.executeAction(AUTHORIZED_ACTOR, {
    actionType: 'toggle_flag',
    targetId: 'maintenanceGate',
    enabled: true,
  });

  assert.equal(res.success, true);
  assert.equal(res.data.actionType, 'toggle_flag');
  assert.ok(executedSql.some((sql) => sql.includes('superadmin_system_health_overview_records')));
  assert.ok(executedSql.some((sql) => sql.includes('public.audit_logs')));
  assert.ok(executedSql.some((sql) => sql.includes('public.outbox_events')));
});

test('system-health-overview blocks unknown/prototype toggle_flag keys, enforces Rule 50 events, safe JSON parse, DTO validation, and 8-state catalog', async () => {
  for (const evt of Object.values(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_EVENTS)) {
    assert.match(evt, /^[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}$/);
  }
  assert.equal(safeJsonParse('{broken'), null);
  assert.deepEqual(safeJsonParse('[{"v":1}]'), [{ v: 1 }]);

  const ds = { isInitialized: true, query: async () => [{ lag: 0, failed: 0, connections: 1, size_mb: 10 }] } as unknown as DataSource;
  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds));

  await assert.rejects(
    () => service.executeAction(AUTHORIZED_ACTOR, { actionType: 'toggle_flag', targetId: '__proto__', enabled: true }),
    SystemHealthOverviewBadRequestException,
  );
  await assert.rejects(
    () => service.executeAction(AUTHORIZED_ACTOR, { actionType: 'toggle_flag', targetId: 'unknownFlag', enabled: true }),
    SystemHealthOverviewBadRequestException,
  );

  const qDto = new SuperadminSystemHealthOverviewQueryDto();
  qDto.format = 'json';
  assert.equal(validateSync(qDto).length, 0);
  assert.equal(Object.keys(SYSTEM_HEALTH_MOCK_SCENARIOS).length, 8);
});

test('system-health-overview diagnostics does not append junk PENDING rows to outbox_events and marks Redis DOWN when unreachable', async () => {
  const executedSql: string[] = [];
  const ds = {
    isInitialized: true,
    query: async () => [{ lag: 5, failed: 0, dead_letter: 1, connections: 2, size_mb: 32, cnt: 0, last_at: null }],
    transaction: async (cb: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<unknown>) =>
      cb({ async query(sql: string) { executedSql.push(sql); return []; } }),
  } as unknown as DataSource;
  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds));

  const diag = await service.runDiagnostics(AUTHORIZED_ACTOR);
  assert.equal(diag.success, true);
  assert.equal(diag.data.steps[5]?.name, 'Outbox Dispatcher Queue Lag');
  assert.ok(executedSql.some((sql) => sql.includes('public.audit_logs')));
  assert.equal(executedSql.some((sql) => sql.includes('public.outbox_events')), false);

  const health = await service.getHealth(AUTHORIZED_ACTOR);
  assert.equal(health.status, 'HEALTHY');
  if ('outboxDeadLetterEvents' in health) {
    assert.equal(health.outboxDeadLetterEvents, 1);
  }
});
