// RESPONSIBILITY: Behavioral unit tests for api-access-keys service lifecycle, repository fail-closed persistence, and RAG projection.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminApiAccessKeysConflictException,
  SuperadminApiAccessKeysInternalException,
  SuperadminApiAccessKeysValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-exceptions/superadmin-api-access-keys-exceptions.js';
import { SuperadminApiAccessKeysRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-mappers/superadmin-api-access-keys-rag.mapper.js';
import { SuperadminApiAccessKeysReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-repositories/superadmin-api-access-keys-read.repository.js';
import {
  type ApiAccessKeyMetadataRecord,
  SuperadminApiAccessKeysService,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-services/superadmin-api-access-keys.service.js';

function createInMemoryRepoDouble(): SuperadminApiAccessKeysReadRepository {
  const store = new Map<string, ApiAccessKeyMetadataRecord>();
  return {
    findAllAsync: async (filter?: { libraryId?: string; status?: 'ACTIVE' | 'REVOKED' }) =>
      Array.from(store.values()).filter(
        (r) =>
          (!filter?.libraryId || r.libraryId === filter.libraryId) &&
          (!filter?.status || r.status === filter.status),
      ),
    findByIdAsync: async (keyId: string) => store.get(keyId),
    saveAsync: async (record: ApiAccessKeyMetadataRecord) => {
      store.set(record.id, record);
      return record;
    },
  } as unknown as SuperadminApiAccessKeysReadRepository;
}

test('api-access-keys issues, rotates active keys, revokes, and blocks rotating revoked keys', async () => {
  const service = new SuperadminApiAccessKeysService(createInMemoryRepoDouble());
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [
      'superadmin.api_access.keys.view',
      'superadmin.api_access.keys.create',
      'superadmin.api_access.keys.revoke',
    ],
  };

  const issued = await service.issue(actor, {
    libraryId: 'lib-1',
    label: 'ERP Sync Key',
    scopes: ['members:read'],
    ipAllowlist: ['10.0.0.0/16'],
    rateLimitRpm: 500,
  });
  assert.equal(issued.status, 'ACTIVE');
  assert.ok(issued.plainTextSecret.startsWith('pk_v1_'));
  assert.deepEqual(issued.ipAllowlist, ['10.0.0.0/16']);
  assert.equal(issued.rateLimitRpm, 500);

  const rotated = await service.rotate(actor, issued.id);
  assert.equal(rotated.status, 'ACTIVE');
  assert.notEqual(rotated.keyPrefix, issued.keyPrefix);
  assert.notEqual(rotated.plainTextSecret, issued.plainTextSecret);

  const listed = await service.list(actor, { libraryId: 'lib-1', status: 'ACTIVE' });
  assert.equal(listed.total, 1);

  const revoked = await service.revoke(actor, issued.id);
  assert.equal(revoked.status, 'REVOKED');

  await assert.rejects(() => service.rotate(actor, issued.id), SuperadminApiAccessKeysConflictException);
  await assert.rejects(() => service.rotate(actor, 'not-a-uuid'), SuperadminApiAccessKeysValidationException);
});

test('api-access-keys read repository executes parameterized SQL and fails closed when DataSource is unavailable', async () => {
  const uninitRepo = new SuperadminApiAccessKeysReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.findAllAsync(), SuperadminApiAccessKeysInternalException);
  await assert.rejects(() => uninitRepo.findByIdAsync('00000000-0000-4000-8000-000000000001'), SuperadminApiAccessKeysInternalException);

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const mockDs = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      return [];
    },
  } as unknown as DataSource;

  const repo = new SuperadminApiAccessKeysReadRepository(mockDs);
  const rows = await repo.findAllAsync({ libraryId: 'lib-1', status: 'ACTIVE' });
  assert.deepEqual(rows, []);
  assert.match(captured[0].sql, /deleted_at IS NULL/);
  assert.match(captured[0].sql, /payload->>'libraryId' = \$1/);
  assert.match(captured[0].sql, /payload->>'status' = \$2/);
  assert.doesNotMatch(captured[0].sql, /CREATE TABLE|ALTER TABLE/i);
});

test('api-access-keys RAG mapper formats compact markdown', () => {
  const md = SuperadminApiAccessKeysRagMapper.toRagDocument({
    total: 1,
    items: [
      {
        id: '550e8400-e29b-41d4-a716-446655440000',
        libraryId: 'lib-1',
        label: 'ERP Sync Key',
        keyPrefix: 'libos_12345678',
        scopes: ['members:read'],
        status: 'ACTIVE',
        createdAt: '2026-12-13T10:00:00.000Z',
      },
    ],
  });
  assert.match(md, /^# Superadmin API Access Keys/);
  assert.match(md, /\*\*ERP Sync Key\*\*/);
});
