// RESPONSIBILITY: Unit tests for SuperadminDomainOutboxDispatchService covering Redis Stream publish, retry backoff, DLQ quarantine, and consumer hooks.
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';

import { SuperadminDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-superadmin-domain-outbox-dispatch.service.js';

function createFixture(row, redisImpl) {
  const updates = [];
  const source = {
    isInitialized: true,
    options: { type: 'postgres' },
    async transaction(_isolation, work) {
      const tx = {
        queryRunner: { isTransactionActive: true },
        async query(sql, params) {
          if (sql.includes('current_database() AS name')) {
            return [{ name: 'library_os_master', read_only: 'off' }];
          }
          if (sql.includes('FOR UPDATE SKIP LOCKED')) {
            return row ? [row] : [];
          }
          if (sql.includes('UPDATE public.outbox_events')) {
            updates.push({ status: params[1], attempt: params[2], delayMs: params[3] });
            return [{ id: params[0] }];
          }
          return [];
        },
      };
      return work(tx);
    },
  };
  const redis = { sendCommand: redisImpl };
  return { source, redis, updates };
}

const config = {
  masterDatabase: 'library_os_master',
  streamKey: 'superadmin:domain-events',
  maxAttempts: 3,
  retryBaseMs: 1000,
  retryMaxMs: 10000,
};

test('publishes registered superadmin domain event to Redis Stream and invokes consumer post-commit', async () => {
  const row = {
    id: randomUUID(),
    event_id: randomUUID(),
    event_type: 'BILLING.INVOICE.CREATED',
    aggregate_id: randomUUID(),
    schema_version: 1,
    payload: { invoiceId: 'INV-101', amount: 1180 },
    attempt_count: 0,
  };
  const commands = [];
  const consumed = [];
  const { source, redis, updates } = createFixture(row, async (cmd) => {
    commands.push(cmd);
    return '1700000000000-0';
  });

  const svc = new SuperadminDomainOutboxDispatchService(source, redis, config, async (evt) => {
    consumed.push(evt.eventType);
  });
  const res = await svc.dispatchOne();
  assert.equal(res, 'PUBLISHED');
  assert.equal(commands.length, 1);
  assert.equal(commands[0][0], 'XADD');
  assert.equal(commands[0][1], 'superadmin:domain-events');
  assert.deepEqual(commands[0].slice(2, 6), ['MAXLEN', '~', '10000', '*']);
  assert.equal(commands[0][7], row.event_id);
  assert.deepEqual(updates, [{ status: 'PUBLISHED', attempt: 1, delayMs: 1000 }]);
  assert.deepEqual(consumed, ['BILLING.INVOICE.CREATED']);
});

test('supports custom streamMaxLen and rejects invalid bounds', async () => {
  const row = {
    id: randomUUID(),
    event_id: randomUUID(),
    event_type: 'BILLING.INVOICE.CREATED',
    aggregate_id: randomUUID(),
    schema_version: 1,
    payload: { invoiceId: 'INV-102', amount: 500 },
    attempt_count: 0,
  };
  const commands = [];
  const f = createFixture(row, async (cmd) => { commands.push(cmd); return '1700000000000-2'; });
  const svc = new SuperadminDomainOutboxDispatchService(f.source, f.redis, { ...config, streamMaxLen: 2000 });
  assert.equal(await svc.dispatchOne(), 'PUBLISHED');
  assert.deepEqual(commands[0].slice(2, 6), ['MAXLEN', '~', '2000', '*']);
  assert.throws(() => new SuperadminDomainOutboxDispatchService(f.source, f.redis, { ...config, streamMaxLen: 10 }), /CONFIG_INVALID/);
});

test('retries with backoff on Redis failure and dead-letters at maxAttempts', async () => {
  const row = {
    id: randomUUID(),
    event_id: randomUUID(),
    event_type: 'WEBHOOK.ENDPOINT.SAVED',
    aggregate_id: randomUUID(),
    schema_version: 1,
    payload: { endpointId: 'ep-1' },
    attempt_count: 0,
  };
  const f1 = createFixture(row, async () => { throw new Error('REDIS_DOWN'); });
  const r1 = await new SuperadminDomainOutboxDispatchService(f1.source, f1.redis, config).dispatchOne();
  assert.equal(r1, 'RETRY_SCHEDULED');
  assert.deepEqual(f1.updates, [{ status: 'PENDING', attempt: 1, delayMs: 1000 }]);

  const f2 = createFixture({ ...row, attempt_count: 2 }, async () => { throw new Error('REDIS_DOWN'); });
  const r2 = await new SuperadminDomainOutboxDispatchService(f2.source, f2.redis, config).dispatchOne();
  assert.equal(r2, 'DEAD_LETTER');
  assert.deepEqual(f2.updates, [{ status: 'DEAD_LETTER', attempt: 3, delayMs: 4000 }]);
});

test('quarantines unregistered poison event to DEAD_LETTER without calling Redis', async () => {
  const row = {
    id: randomUUID(),
    event_id: randomUUID(),
    event_type: 'FAKE.UNREGISTERED.EVENT',
    aggregate_id: randomUUID(),
    schema_version: 1,
    payload: {},
    attempt_count: 0,
  };
  let redisCalled = false;
  const f = createFixture(row, async () => { redisCalled = true; return '1-0'; });
  const r = await new SuperadminDomainOutboxDispatchService(f.source, f.redis, config).dispatchOne();
  assert.equal(r, 'DEAD_LETTER');
  assert.equal(redisCalled, false);
  assert.deepEqual(f.updates, [{ status: 'DEAD_LETTER', attempt: 1, delayMs: 1000 }]);
});
