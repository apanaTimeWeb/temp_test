// RESPONSIBILITY: Unit test ensuring createTenantDataSource mirrors DB_SSL=false parity safely.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { DatabasePolicy } from '@/core/database/database-policy.js';
import type { TenantRecord } from '@/core/database/tenant-registry.js';
import { createTenantDataSource } from '@/core/database/typeorm-tenant-data-source.js';

const policy: DatabasePolicy = {
  masterDatabase: 'library_master',
  schemaVersion: 'v1',
  totalConnections: 4,
  masterPool: 2,
  tenantPool: 2,
  maxTenantPools: 1,
  acquireMs: 100,
  idleMs: 1000,
  statementMs: 100,
  transactionMs: 200,
};

const record: Readonly<TenantRecord> = Object.freeze({
  libraryId: '11111111-1111-4111-8111-111111111111',
  databaseIdentifier: 'tenant_a',
  revision: 0,
  status: 'ACTIVE',
  attemptId: '33333333-3333-4333-8333-333333333333',
  schemaVersion: 'v1',
  verifiedAt: '2026-01-01T00:00:00Z',
});

test('createTenantDataSource honors DB_SSL=false without ca and enforces ca otherwise', () => {
  const prevSsl = process.env.DB_SSL;
  const baseConn = { host: '127.0.0.1', port: 5432, username: 'postgres', password: 'secret', ca: '' };
  try {
    process.env.DB_SSL = 'false';
    const dsNoSsl = createTenantDataSource(policy, record, baseConn);
    assert.equal((dsNoSsl.options as { ssl?: unknown }).ssl, false);

    delete process.env.DB_SSL;
    assert.throws(() => createTenantDataSource(policy, record, baseConn), /DATABASE\.CONFIG\.INVALID/);
    const dsWithSsl = createTenantDataSource(policy, record, { ...baseConn, ca: 'CERT_PEM' });
    assert.deepEqual((dsWithSsl.options as { ssl?: unknown }).ssl, { ca: 'CERT_PEM', rejectUnauthorized: true });
  } finally {
    if (prevSsl === undefined) delete process.env.DB_SSL;
    else process.env.DB_SSL = prevSsl;
  }
});
