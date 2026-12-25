// RESPONSIBILITY: Unit tests for AdminDomainOutboxDispatchService covering Redis Stream publish, retry backoff, DLQ quarantine, and newly registered manager events.
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';

import { AdminDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-admin-domain-outbox-dispatch.service.js';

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
  return { source, redis: { sendCommand: redisImpl }, updates };
}

const config = {
  masterDatabase: 'library_os_master',
  streamKey: 'admin:domain-events',
  maxAttempts: 3,
  retryBaseMs: 1000,
  retryMaxMs: 10000,
};

test('publishes registered admin/manager events including FINANCE.REFERRAL.DELETED and MEMBER.ID_CARD.GENERATED', async () => {
  for (const eventType of ['FINANCE.REFERRAL.DELETED', 'MEMBER.ID_CARD.GENERATED', 'MEMBER.ID_CARD.PRINTED']) {
    const row = {
      id: randomUUID(),
      event_id: randomUUID(),
      event_type: eventType,
      aggregate_id: randomUUID(),
      schema_version: 1,
      payload: { branchId: randomUUID() },
      attempt_count: 0,
    };
    const commands = [];
    const consumed = [];
    const { source, redis, updates } = createFixture(row, async (cmd) => {
      commands.push(cmd);
      return '1700000000000-0';
    });

    const svc = new AdminDomainOutboxDispatchService(source, redis, config, async (evt) => {
      consumed.push(evt.eventType);
    });
    assert.equal(await svc.dispatchOne(), 'PUBLISHED');
    assert.equal(commands[0][0], 'XADD');
    assert.equal(commands[0][1], 'admin:domain-events');
    assert.deepEqual(commands[0].slice(2, 6), ['MAXLEN', '~', '10000', '*']);
    assert.equal(commands[0][7], row.event_id);
    assert.deepEqual(updates, [{ status: 'PUBLISHED', attempt: 1, delayMs: 1000 }]);
    assert.deepEqual(consumed, [eventType]);
  }
});

test('supports custom streamMaxLen and rejects invalid bounds', async () => {
  const row = {
    id: randomUUID(),
    event_id: randomUUID(),
    event_type: 'ADMIN.SEATS_MATRIX.SEAT_ALLOCATED',
    aggregate_id: randomUUID(),
    schema_version: 1,
    payload: { seatId: randomUUID() },
    attempt_count: 0,
  };
  const commands = [];
  const f = createFixture(row, async (cmd) => { commands.push(cmd); return '1700000000000-1'; });
  const svc = new AdminDomainOutboxDispatchService(f.source, f.redis, { ...config, streamMaxLen: 500 });
  assert.equal(await svc.dispatchOne(), 'PUBLISHED');
  assert.deepEqual(commands[0].slice(2, 6), ['MAXLEN', '~', '500', '*']);
  assert.throws(() => new AdminDomainOutboxDispatchService(f.source, f.redis, { ...config, streamMaxLen: 50 }), /CONFIG_INVALID/);
  assert.throws(() => new AdminDomainOutboxDispatchService(f.source, f.redis, { ...config, streamMaxLen: 10000001 }), /CONFIG_INVALID/);
});

test('retries with exponential backoff on Redis failure and dead-letters at maxAttempts', async () => {
  const row = {
    id: randomUUID(),
    event_id: randomUUID(),
    event_type: 'ADMIN.SEATS_MATRIX.SEAT_ALLOCATED',
    aggregate_id: randomUUID(),
    schema_version: 1,
    payload: { seatId: randomUUID() },
    attempt_count: 0,
  };
  const f1 = createFixture(row, async () => { throw new Error('REDIS_DOWN'); });
  assert.equal(await new AdminDomainOutboxDispatchService(f1.source, f1.redis, config).dispatchOne(), 'RETRY_SCHEDULED');
  assert.deepEqual(f1.updates, [{ status: 'PENDING', attempt: 1, delayMs: 1000 }]);

  const f2 = createFixture({ ...row, attempt_count: 2 }, async () => { throw new Error('REDIS_DOWN'); });
  assert.equal(await new AdminDomainOutboxDispatchService(f2.source, f2.redis, config).dispatchOne(), 'DEAD_LETTER');
  assert.deepEqual(f2.updates, [{ status: 'DEAD_LETTER', attempt: 3, delayMs: 4000 }]);
});

test('quarantines unregistered poison event to DEAD_LETTER without calling Redis', async () => {
  const row = {
    id: randomUUID(),
    event_id: randomUUID(),
    event_type: 'FAKE.ADMIN.UNREGISTERED',
    aggregate_id: randomUUID(),
    schema_version: 1,
    payload: {},
    attempt_count: 0,
  };
  let redisCalled = false;
  const f = createFixture(row, async () => { redisCalled = true; return '1-0'; });
  assert.equal(await new AdminDomainOutboxDispatchService(f.source, f.redis, config).dispatchOne(), 'DEAD_LETTER');
  assert.equal(redisCalled, false);
  assert.deepEqual(f.updates, [{ status: 'DEAD_LETTER', attempt: 1, delayMs: 1000 }]);
});
