// RESPONSIBILITY: Unit tests for superadmin-system-health-overview telemetry, RAG formatting, secret redaction, and authz.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { ConfigService } from '@nestjs/config';
import type { DataSource } from 'typeorm';

import { SuperadminSystemHealthOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.system.health.view'],
};

test('system-health-overview returns HEALTHY when PostgreSQL DataSource is initialized', async () => {
  const ds = { isInitialized: true, query: async () => [{ lag: 0, connections: 4, size_mb: 128 }] } as unknown as DataSource;
  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds));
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
  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds));
  const res = await service.getHealth(AUTHORIZED_ACTOR);
  assert.equal(res.status, 'DEGRADED');
  if ('postgresMaster' in res) {
    assert.equal(res.postgresMaster, 'DOWN');
  }
});

test('system-health-overview redacts credentials from REDIS_URL in service node label', async () => {
  const ds = { isInitialized: true, query: async () => [{ lag: 0 }] } as unknown as DataSource;
  const config = {
    get: (key: string) => {
      if (key === 'REDIS_URL') return 'redis://default:super-secret-password@redis.internal:6379/0';
      return undefined;
    },
  } as unknown as ConfigService;

  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds), config);
  const res = await service.getHealth(AUTHORIZED_ACTOR);
  assert.equal('services' in res, true);
  if ('services' in res) {
    const redisService = res.services.find((s) => s.id === 'srv-redis');
    assert.equal(redisService?.node, 'redis.internal:6379');
    assert.equal(JSON.stringify(res).includes('super-secret-password'), false);
  }
});

test('system-health-overview supports ?format=rag response formatting', async () => {
  const ds = { isInitialized: true, query: async () => [{ lag: 2 }] } as unknown as DataSource;
  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds));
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
  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(undefined));
  await assert.rejects(
    () => service.getHealth({ actorId: 'user-1', roleId: 'ADMIN', permissions: [] }),
    (err: unknown) => err instanceof Error,
  );
});
