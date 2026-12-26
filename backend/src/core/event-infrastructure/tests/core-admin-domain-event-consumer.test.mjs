// RESPONSIBILITY: Unit tests for CoreAdminDomainEventConsumerService verifying all 7 domain families, bounded ring metrics, safe hook failure isolation, and dispatch integration.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import {
  CoreAdminDomainEventConsumerService,
  resolveAdminDomainFamily,
} from '@/core/event-infrastructure/services/core-admin-domain-event-consumer.service.js';
import {
  CoreAdminDomainNotificationProjectorService,
  buildProjectedAdminNotification,
  deriveProjectedNotificationId,
} from '@/core/event-infrastructure/services/core-admin-domain-notification-projector.service.js';
import { AdminDomainOutboxDispatchService } from '@/core/event-infrastructure/services/core-admin-domain-outbox-dispatch.service.js';

function makeEvent(eventType, payload = { secretEmail: 'hidden@example.com' }) {
  return {
    id: randomUUID(),
    eventId: randomUUID(),
    eventType,
    aggregateId: randomUUID(),
    schemaVersion: 1,
    payload,
    attemptCount: 0,
  };
}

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

test('dispatches all 7 Admin domain families, triggers hooks, tracks metrics, and avoids logging raw payload PII', async () => {
  const logs = [];
  const warnings = [];
  const hooked = [];
  const consumer = new CoreAdminDomainEventConsumerService({
    logger: { log: (entry) => logs.push(entry), warn: (entry) => warnings.push(entry) },
    hooks: {
      'ADMIN.SETTINGS_PROFILE': (_e, d) => { hooked.push(d); },
      'MEMBER.BLACKLIST': (_e, d) => { hooked.push(d); },
      'FINANCE.SECURITY_DEPOSIT': (_e, d) => { hooked.push(d); },
      'ADMIN.STAFF_PAYROLL': (_e, d) => { hooked.push(d); },
      'COMMUNICATION.WHATSAPP_TEMPLATE': (_e, d) => { hooked.push(d); },
      'COMMUNICATION.NOTICE': (_e, d) => { hooked.push(d); },
      'COMMUNICATION.WHATSAPP_LOG': (_e, d) => { hooked.push(d); },
    },
  });

  const events = [
    'ADMIN.SETTINGS_PROFILE.UPDATED',
    'MEMBER.BLACKLIST.ADDED',
    'ADMIN.MEMBERS_BLACKLIST.BLACKLISTED',
    'FINANCE.SECURITY_DEPOSIT.SETTLED',
    'ADMIN.STAFF_PAYROLL.DISBURSED',
    'COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED',
    'COMMUNICATION.NOTICE.BROADCASTED',
    'ADMIN.COMMUNICATION_NOTICE.CREATED',
    'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
  ];

  for (const eventType of events) {
    await consumer.consume(makeEvent(eventType));
  }

  const metrics = consumer.getMetrics();
  assert.equal(metrics.publishedCount, events.length);
  assert.equal(typeof metrics.lastEventAt, 'string');
  assert.equal(metrics.byDomain['ADMIN.SETTINGS_PROFILE'], 1);
  assert.equal(metrics.byDomain['MEMBER.BLACKLIST'], 2);
  assert.equal(metrics.byDomain['FINANCE.SECURITY_DEPOSIT'], 1);
  assert.equal(metrics.byDomain['ADMIN.STAFF_PAYROLL'], 1);
  assert.equal(metrics.byDomain['COMMUNICATION.WHATSAPP_TEMPLATE'], 1);
  assert.equal(metrics.byDomain['COMMUNICATION.NOTICE'], 2);
  assert.equal(metrics.byDomain['COMMUNICATION.WHATSAPP_LOG'], 1);
  assert.equal(metrics.byDomain.OTHER, 0);
  assert.equal(hooked.length, events.length);
  assert.equal(warnings.length, 0);
  assert.equal(logs.length, events.length);
  assert.equal(JSON.stringify(logs).includes('hidden@example.com'), false);
  assert.equal(resolveAdminDomainFamily('DASHBOARD.OVERVIEW.VIEWED'), 'OTHER');
});

test('bounds in-memory ring buffer and isolates hook failures without throwing', async () => {
  const warnings = [];
  const consumer = new CoreAdminDomainEventConsumerService({
    maxRecentEvents: 2,
    logger: { log: () => {}, warn: (entry) => warnings.push(entry) },
    hooks: {
      'ADMIN.STAFF_PAYROLL': () => { throw new Error('HOOK_BOOM'); },
    },
  });

  await consumer.consume(makeEvent('ADMIN.SETTINGS_PROFILE.UPDATED'));
  await consumer.consume(makeEvent('ADMIN.STAFF_PAYROLL.CREATED'));
  await consumer.consume(makeEvent('FINANCE.SECURITY_DEPOSIT.CREATED'));

  const metrics = consumer.getMetrics();
  assert.equal(metrics.publishedCount, 3);
  assert.equal(metrics.recentEvents.length, 2);
  assert.equal(metrics.recentEvents[0].eventType, 'ADMIN.STAFF_PAYROLL.CREATED');
  assert.equal(metrics.recentEvents[1].eventType, 'FINANCE.SECURITY_DEPOSIT.CREATED');
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].event, 'ADMIN_OUTBOX.CONSUMER_HOOK_FAILED');
});

test('integrates cleanly with AdminDomainOutboxDispatchService without dead-lettering', async () => {
  const consumer = new CoreAdminDomainEventConsumerService({
    logger: { log: () => {}, warn: () => {} },
  });
  const config = {
    masterDatabase: 'library_os_master',
    streamKey: 'admin:domain-events',
    maxAttempts: 3,
    retryBaseMs: 1000,
    retryMaxMs: 10000,
  };

  for (const eventType of [
    'ADMIN.SETTINGS_PROFILE.UPDATED',
    'ADMIN.MEMBERS_BLACKLIST.BLACKLISTED',
    'FINANCE.SECURITY_DEPOSIT.CREATED',
    'ADMIN.STAFF_PAYROLL.DISBURSED',
    'COMMUNICATION.WHATSAPP_TEMPLATE.CREATED',
    'COMMUNICATION.NOTICE.BROADCASTED',
    'COMMUNICATION.WHATSAPP_LOG.STATUS_UPDATED',
  ]) {
    const row = {
      id: randomUUID(),
      event_id: randomUUID(),
      event_type: eventType,
      aggregate_id: randomUUID(),
      schema_version: 1,
      payload: { branchId: randomUUID() },
      attempt_count: 0,
    };
    const f = createFixture(row, async () => '1700000000000-0');
    const dispatcher = new AdminDomainOutboxDispatchService(
      f.source,
      f.redis,
      config,
      (event) => consumer.consume(event),
    );
    assert.equal(await dispatcher.dispatchOne(), 'PUBLISHED');
    assert.deepEqual(f.updates, [{ status: 'PUBLISHED', attempt: 1, delayMs: 1000 }]);
  }

  assert.equal(consumer.getMetrics().publishedCount, 7);
});

test('invokes injected notificationDispatcher and isolates dispatcher errors without poisoning outbox', async () => {
  const dispatched = [];
  const warnings = [];
  const consumer = new CoreAdminDomainEventConsumerService({
    logger: { log: () => {}, warn: (entry) => warnings.push(entry) },
    notificationDispatcher: {
      dispatchEvent: async (eventType, payload) => {
        dispatched.push({ eventType, payload });
        if (eventType === 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED') {
          throw new Error('DISPATCHER_BOOM');
        }
        return { handled: true, eventType, readiness: null, results: [] };
      },
    },
  });

  await consumer.consume(makeEvent('COMMUNICATION.NOTICE.BROADCASTED', { noticeId: randomUUID() }));
  await consumer.consume(makeEvent('COMMUNICATION.WHATSAPP_LOG.DISPATCHED', { logId: randomUUID() }));

  assert.equal(dispatched.length, 2);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].event, 'ADMIN_OUTBOX.NOTIFICATION_DISPATCH_FAILED');
  assert.equal(consumer.getMetrics().publishedCount, 2);
});

test('projects domain events idempotently into admin_notifications, skips unscoped/self-loop events, and isolates DB failures', async () => {
  const libId = randomUUID();
  const branchId = randomUUID();
  const baseEvent = makeEvent('ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED', {
    tenantScope: { libraryId: libId, branchId },
    reason: 'Short by 200',
  });
  const projectedA = buildProjectedAdminNotification(baseEvent);
  const projectedB = buildProjectedAdminNotification(baseEvent);
  assert.ok(projectedA);
  assert.equal(projectedA.id, deriveProjectedNotificationId(baseEvent.eventId));
  assert.equal(projectedA.id, projectedB?.id);
  assert.equal(projectedA.libraryId, libId);
  assert.equal(projectedA.branchId, branchId);
  assert.equal(projectedA.priority, 'URGENT');
  assert.equal(projectedA.actionLink, '/admin/admin_accounting/accounts_daily_settlement');

  // Unscoped or notification-center self-events must skip cleanly.
  assert.equal(buildProjectedAdminNotification(makeEvent('ACCOUNTING.EXPENSE.CREATED', { description: 'no tenant' })), null);
  assert.equal(buildProjectedAdminNotification(makeEvent('COMMUNICATION.NOTIFICATION.CREATED', { libraryId: libId })), null);

  const sqlCalls = [];
  const projector = new CoreAdminDomainNotificationProjectorService({
    dataSource: {
      isInitialized: true,
      query: async (sql, params) => {
        sqlCalls.push({ sql, params });
        return [];
      },
    },
  });
  const res = await projector.projectEvent(baseEvent);
  assert.deepEqual(res, { projected: true, notificationId: projectedA.id });
  assert.equal(sqlCalls.length, 1);
  assert.equal(sqlCalls[0].sql.includes('ON CONFLICT (id) DO NOTHING'), true);
  assert.equal(sqlCalls[0].sql.includes('admin_notifications_priority_enum'), true);

  const warnings = [];
  const consumer = new CoreAdminDomainEventConsumerService({
    logger: { log: () => {}, warn: (entry) => warnings.push(entry) },
    notificationDispatcher: null,
    notificationProjector: {
      projectEvent: async () => { throw new Error('PROJECTOR_DB_DOWN'); },
    },
  });
  await consumer.consume(baseEvent);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].event, 'ADMIN_OUTBOX.NOTIFICATION_PROJECT_FAILED');
  assert.equal(consumer.getMetrics().publishedCount, 1);
});
