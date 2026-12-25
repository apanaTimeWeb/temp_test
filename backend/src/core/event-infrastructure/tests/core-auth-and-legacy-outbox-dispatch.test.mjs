// RESPONSIBILITY: Unit tests for AuthDomainOutboxDispatchService and legacy lowercase superadmin alias relay.
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';

import { AuthDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-auth-domain-outbox-dispatch.service.js';
import { SuperadminDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-superadmin-domain-outbox-dispatch.service.js';

function createFixture(row, redisImpl) {
  const updates = [];
  const source = {
    isInitialized: true,
    options: { type: 'postgres' },
    async transaction(_isolation, work) {
      return work({
        queryRunner: { isTransactionActive: true },
        async query(sql, params) {
          if (sql.includes('current_database() AS name')) return [{ name: 'library_os_master', read_only: 'off' }];
          if (sql.includes('FOR UPDATE SKIP LOCKED')) return row ? [row] : [];
          if (sql.includes('UPDATE public.outbox_events')) {
            updates.push({ status: params[1], attempt: params[2], delayMs: params[3] });
            return [{ id: params[0] }];
          }
          return [];
        },
      });
    },
  };
  return { source, redis: { sendCommand: redisImpl }, updates };
}

test('AuthDomainOutboxDispatchService publishes registered AUTH.* events', async () => {
  for (const eventType of ['AUTH.PASSWORD_RECOVERY.OTP_ISSUED', 'AUTH.SIGN_IN.LOGIN_FAILED', 'AUTH.SIGN_IN.SESSION_CREATED']) {
    const row = { id: randomUUID(), event_id: randomUUID(), event_type: eventType, aggregate_id: randomUUID(), schema_version: 1, payload: { ok: true }, attempt_count: 0 };
    const cmds = [];
    const f = createFixture(row, async (c) => { cmds.push(c); return '1700000000000-0'; });
    const svc = new AuthDomainOutboxDispatchService(f.source, f.redis, { masterDatabase: 'library_os_master', streamKey: 'auth:domain-events', maxAttempts: 3, retryBaseMs: 1000, retryMaxMs: 10000 });
    assert.equal(await svc.dispatchOne(), 'PUBLISHED');
    assert.equal(cmds[0][1], 'auth:domain-events');
    assert.deepEqual(cmds[0].slice(2, 6), ['MAXLEN', '~', '10000', '*']);
    assert.deepEqual(f.updates, [{ status: 'PUBLISHED', attempt: 1, delayMs: 1000 }]);
  }
});

test('AuthDomainOutboxDispatchService honors custom streamMaxLen and rejects invalid bounds', async () => {
  const row = { id: randomUUID(), event_id: randomUUID(), event_type: 'AUTH.SIGN_IN.SESSION_CREATED', aggregate_id: randomUUID(), schema_version: 1, payload: { ok: true }, attempt_count: 0 };
  const cmds = [];
  const f = createFixture(row, async (c) => { cmds.push(c); return '1700000000000-2'; });
  const svc = new AuthDomainOutboxDispatchService(f.source, f.redis, { masterDatabase: 'library_os_master', streamKey: 'auth:domain-events', maxAttempts: 3, retryBaseMs: 1000, retryMaxMs: 10000, streamMaxLen: 250 });
  assert.equal(await svc.dispatchOne(), 'PUBLISHED');
  assert.deepEqual(cmds[0].slice(2, 6), ['MAXLEN', '~', '250', '*']);
  assert.throws(() => new AuthDomainOutboxDispatchService(f.source, f.redis, { masterDatabase: 'library_os_master', streamKey: 'auth:domain-events', maxAttempts: 3, retryBaseMs: 1000, retryMaxMs: 10000, streamMaxLen: 0 }), /CONFIG_INVALID/);
});

test('SuperadminDomainOutboxDispatchService relays legacy lowercase event with canonical name + legacy_event_type', async () => {
  const row = { id: randomUUID(), event_id: randomUUID(), event_type: 'superadmin.branches.created', aggregate_id: randomUUID(), schema_version: 1, payload: { branchId: 'b1' }, attempt_count: 0 };
  const cmds = [];
  const f = createFixture(row, async (c) => { cmds.push(c); return '1700000000000-1'; });
  const svc = new SuperadminDomainOutboxDispatchService(f.source, f.redis, { masterDatabase: 'library_os_master', streamKey: 'sa:domain-events', maxAttempts: 3, retryBaseMs: 1000, retryMaxMs: 10000 });
  assert.equal(await svc.dispatchOne(), 'PUBLISHED');
  assert.deepEqual(cmds[0].slice(2, 6), ['MAXLEN', '~', '10000', '*']);
  assert.equal(cmds[0][9], 'BRANCHES.BRANCH.CREATED');
  assert.ok(cmds[0].includes('legacy_event_type'));
  assert.ok(cmds[0].includes('superadmin.branches.created'));
});
