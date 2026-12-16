// RESPONSIBILITY: Behavioral unit tests for api-rate-limits-policy service, repository fail-closed persistence, and RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminApiRateLimitsPolicyInternalException,
  SuperadminApiRateLimitsPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-exceptions/superadmin-api-rate-limits-policy-exceptions.js';
import { SuperadminApiRateLimitsPolicyRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-mappers/superadmin-api-rate-limits-policy-rag.mapper.js';
import {
  type ApiRateLimitPolicyEntityRecord,
  SuperadminApiRateLimitsPolicyRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-repositories/superadmin-api-rate-limits-policy.repository.js';
import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-services/superadmin-api-rate-limits-policy.service.js';

function createInMemoryPolicyRepoDouble(): SuperadminApiRateLimitsPolicyRepository {
  const store = new Map<string, ApiRateLimitPolicyEntityRecord>();
  return {
    findAllAsync: async (filter?: { planCode?: string }) =>
      Array.from(store.values()).filter((r) => !filter?.planCode || r.planCode === filter.planCode),
    saveAsync: async (record: ApiRateLimitPolicyEntityRecord) => {
      store.set(record.planCode, record);
      return record;
    },
  } as unknown as SuperadminApiRateLimitsPolicyRepository;
}

test('api-rate-limits-policy upserts, lists with planCode filter, enforces RBAC and validates bounds', async () => {
  const service = new SuperadminApiRateLimitsPolicyService(createInMemoryPolicyRepoDouble());
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.api_rate_limits.view', 'superadmin.api_rate_limits.manage'],
  };

  const policy = await service.upsert(actor, {
    planCode: 'ENTERPRISE',
    requestsPerMinute: 5000,
    burstLimit: 10000,
    dailyQuota: 250000,
    enforceIpAllowlist: true,
    globalIpAllowlist: ['10.0.0.0/16', '192.168.1.0/24'],
  });
  assert.equal(policy.requestsPerMinute, 5000);
  assert.equal(policy.dailyQuota, 250000);
  assert.equal(policy.enforceIpAllowlist, true);
  assert.deepEqual(policy.globalIpAllowlist, ['10.0.0.0/16', '192.168.1.0/24']);

  await assert.rejects(
    () =>
      service.upsert(actor, {
        planCode: 'ENTERPRISE',
        requestsPerMinute: 300,
        burstLimit: 50,
        dailyQuota: 50000,
        enforceIpAllowlist: true,
        globalIpAllowlist: ['not-a-cidr'],
      }),
    SuperadminApiRateLimitsPolicyValidationException,
  );

  const filtered = await service.list(actor, { planCode: 'ENTERPRISE' });
  assert.equal(filtered.total, 1);

  await assert.rejects(
    () => service.upsert(actor, { planCode: 'ENTERPRISE', requestsPerMinute: 1, burstLimit: 10 }),
    SuperadminApiRateLimitsPolicyValidationException,
  );

  await assert.rejects(
    () => service.list({ actorId: 'viewer-1', roleId: 'VIEWER', permissions: [] }),
    (err: unknown) => err instanceof Error && err.message.includes('API_RATE_LIMITS.FORBIDDEN'),
  );
});

test('api-rate-limits-policy repository uses parameterized SQL without runtime DDL and fails closed when DataSource unavailable', async () => {
  const uninitRepo = new SuperadminApiRateLimitsPolicyRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.findAllAsync(), SuperadminApiRateLimitsPolicyInternalException);

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const repo = new SuperadminApiRateLimitsPolicyRepository({
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      return [];
    },
  } as unknown as DataSource);

  const rows = await repo.findAllAsync({ planCode: 'PRO' });
  assert.deepEqual(rows, []);
  assert.match(captured[0].sql, /deleted_at IS NULL AND plan_code = \$1/);
  assert.deepEqual(captured[0].params, ['PRO']);
  assert.doesNotMatch(captured[0].sql, /CREATE TABLE|ALTER TABLE/i);
});

test('api-rate-limits-policy RAG mapper formats policy records', () => {
  const doc = SuperadminApiRateLimitsPolicyRagMapper.toRagDocument([
    { planCode: 'ENTERPRISE', requestsPerMinute: 5000, burstLimit: 10000 },
  ]);
  assert.equal(doc.format, 'rag');
  assert.equal(doc.total, 1);
  assert.match(doc.document, /ENTERPRISE/);
});
