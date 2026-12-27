// RESPONSIBILITY: Unit tests for CoreExternalNotificationDispatcherService covering fail-closed env gating, forward-only DB updates, multi-channel dispatch, and PII safety.
// FLOW: tsx --test -> core-external-notification-dispatcher.test.ts

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import type { TransportFetchFn } from '@/core/notifications/adapters/core-whatsapp-cloud.adapter.js';
import { CoreExternalNotificationDispatcherService } from '@/core/notifications/services/core-external-notification-dispatcher.service.js';

interface RecordedQuery {
  readonly sql: string;
  readonly params: readonly unknown[];
}

function makeFakeDataSource(
  handler: (sql: string, params: readonly unknown[]) => unknown,
): { dataSource: DataSource; queries: RecordedQuery[] } {
  const queries: RecordedQuery[] = [];
  const dataSource = {
    isInitialized: true,
    async query(sql: string, params: unknown[] = []): Promise<unknown> {
      queries.push({ sql, params });
      return handler(sql, params);
    },
  } as unknown as DataSource;
  return { dataSource, queries };
}

function makeLogger(): {
  logger: { log: (m: unknown) => void; warn: (m: unknown) => void };
  logs: unknown[];
  warnings: unknown[];
} {
  const logs: unknown[] = [];
  const warnings: unknown[] = [];
  return {
    logger: { log: (m) => logs.push(m), warn: (m) => warnings.push(m) },
    logs,
    warnings,
  };
}

test('unconfigured env fails closed with PROVIDER_NOT_CONFIGURED, zero fetch calls, and marks WhatsApp log FAILED so rows never stick in QUEUED', async () => {
  let fetchCalled = false;
  const mockFetch: TransportFetchFn = async () => {
    fetchCalled = true;
    return new Response('{}', { status: 200 });
  };
  const logId = randomUUID();
  const libraryId = randomUUID();
  const { dataSource, queries } = makeFakeDataSource(() => [[{ id: logId }], 1]);
  const { logger, logs, warnings } = makeLogger();
  const dispatcher = new CoreExternalNotificationDispatcherService({ logger });

  const outcome = await dispatcher.dispatchEvent(
    'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
    { logId, libraryId, recipientPhone: '+919876543210', messageContent: 'Secret OTP 123456' },
    { env: {}, fetchFn: mockFetch, dataSource },
  );

  assert.equal(outcome.handled, true);
  assert.deepEqual(outcome.readiness, { whatsappCloud: false, whatsappWebhook: false, sms: false, push: false, email: false });
  assert.deepEqual(outcome.results, [
    { channel: 'WHATSAPP', ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null, logUpdated: true },
  ]);
  assert.equal(fetchCalled, false);
  assert.equal(queries.length, 1);
  assert.deepEqual(queries[0].params, [logId, 'FAILED', null, 'PROVIDER_NOT_CONFIGURED', libraryId]);
  assert.equal(warnings.length, 0);
  const serializedLogs = JSON.stringify(logs);
  assert.equal(serializedLogs.includes('9876543210'), false);
  assert.equal(serializedLogs.includes('Secret OTP'), false);

  const nonNotif = await dispatcher.dispatchEvent('ADMIN.SETTINGS_PROFILE.UPDATED', { libraryId: randomUUID() }, { env: {}, fetchFn: mockFetch, dataSource });
  assert.deepEqual(nonNotif, { handled: false, eventType: 'ADMIN.SETTINGS_PROFILE.UPDATED', readiness: null, results: [] });
});

test('configured WhatsApp Cloud persists SENT + real providerMessageId forward-only from QUEUED and loads DB recipient when outbox payload is masked', async () => {
  const logId = randomUUID();
  const libraryId = randomUUID();
  const { dataSource, queries } = makeFakeDataSource((sql) => {
    if (sql.includes('SELECT recipient_phone')) {
      return [{ recipient_phone: '+919876543210', message_content: 'Your fee due is INR 500' }];
    }
    return [[{ id: logId }], 1];
  });
  const { logger, logs } = makeLogger();
  const dispatcher = new CoreExternalNotificationDispatcherService({ logger });

  let fetchCalls = 0;
  const okFetch: TransportFetchFn = async (url, init) => {
    fetchCalls += 1;
    assert.equal(url, 'https://graph.facebook.com/v21.0/555000/messages');
    const body = JSON.parse(String(init?.body)) as { to: string; text: { body: string } };
    assert.equal(body.to, '919876543210');
    assert.equal(body.text.body, 'Your fee due is INR 500');
    return new Response(JSON.stringify({ messages: [{ id: 'wamid.REAL_001' }] }), { status: 200 });
  };

  const env = { WHATSAPP_ACCESS_TOKEN: 'super-secret-token', WHATSAPP_PHONE_NUMBER_ID: '555000' };
  const outcome = await dispatcher.dispatchEvent(
    'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
    { logId, libraryId, recipientPhoneMasked: '******3210' },
    { env, fetchFn: okFetch, dataSource },
  );

  assert.equal(fetchCalls, 1);
  assert.deepEqual(outcome.results, [
    { channel: 'WHATSAPP', ok: true, status: 'SENT', providerMessageId: 'wamid.REAL_001', logUpdated: true },
  ]);
  assert.equal(queries.length, 2);
  assert.match(queries[0].sql, /status::text = 'QUEUED'/);
  assert.match(queries[1].sql, /status::text = 'QUEUED'/);
  assert.match(queries[1].sql, /deleted_at IS NULL/);
  assert.deepEqual(queries[1].params, [logId, 'SENT', 'wamid.REAL_001', null, libraryId]);

  const serializedLogs = JSON.stringify(logs);
  assert.equal(serializedLogs.includes('9876543210'), false);
  assert.equal(serializedLogs.includes('super-secret-token'), false);
  assert.equal(serializedLogs.includes('fee due'), false);
});

test('configured WhatsApp Cloud failure (HTTP 500 / NETWORK_ERROR / INVALID_RECIPIENT) marks row FAILED with safe truncated error', async () => {
  const logId = randomUUID();
  const libraryId = randomUUID();
  const { dataSource, queries } = makeFakeDataSource(() => [[{ id: logId }], 1]);
  const { logger } = makeLogger();
  const dispatcher = new CoreExternalNotificationDispatcherService({ logger });
  const env = { WHATSAPP_ACCESS_TOKEN: 'tok', WHATSAPP_PHONE_NUMBER_ID: '123' };

  const err500: TransportFetchFn = async () => new Response('sensitive provider trace', { status: 500 });
  const r1 = await dispatcher.dispatchEvent(
    'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
    { logId, libraryId, recipientPhone: '+919876543210', messageContent: 'Private msg' },
    { env, fetchFn: err500, dataSource },
  );
  assert.equal(r1.results[0].status, 'HTTP_500');
  assert.equal(r1.results[0].ok, false);
  assert.equal(r1.results[0].logUpdated, true);
  assert.deepEqual(queries[0].params, [logId, 'FAILED', null, 'HTTP_500', libraryId]);

  const netErr: TransportFetchFn = async () => { throw new TypeError('socket hangup'); };
  const r2 = await dispatcher.dispatchEvent(
    'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
    { logId, libraryId, recipientPhone: '+919876543210', messageContent: 'Private msg' },
    { env, fetchFn: netErr, dataSource },
  );
  assert.equal(r2.results[0].status, 'NETWORK_ERROR');
  assert.deepEqual(queries[1].params, [logId, 'FAILED', null, 'NETWORK_ERROR', libraryId]);

  const r3 = await dispatcher.dispatchEvent(
    'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
    { logId, libraryId, recipientPhone: 'bad-phone', messageContent: 'Private msg' },
    { env, fetchFn: err500, dataSource },
  );
  assert.equal(r3.results[0].status, 'INVALID_RECIPIENT');
  assert.deepEqual(queries[2].params, [logId, 'FAILED', null, 'INVALID_RECIPIENT', libraryId]);
});

test('multi-channel notice & notification events dispatch SMS + Push webhooks and isolate HTTP 500 failures without leaking secrets', async () => {
  const { logger, logs } = makeLogger();
  const dispatcher = new CoreExternalNotificationDispatcherService({ logger });
  const env = {
    SMS_WEBHOOK_URL: 'https://sms.example.test/send',
    SMS_API_KEY: 'sms-secret-999',
    PUSH_WEBHOOK_URL: 'https://push.example.test/send',
    PUSH_API_KEY: 'push-secret-888',
  };
  const calls: string[] = [];
  const mixedFetch: TransportFetchFn = async (url) => {
    calls.push(url);
    if (url.includes('sms.example.test')) {
      return new Response(JSON.stringify({ id: 'sms-real-42' }), { status: 202 });
    }
    return new Response('push gateway down', { status: 500 });
  };

  const outcome = await dispatcher.dispatchEvent(
    'COMMUNICATION.NOTICE.BROADCASTED',
    {
      noticeId: randomUUID(),
      channels: ['SMS', 'PUSH', 'IN_APP'],
      recipientPhone: '+919876543210',
      deviceToken: 'fcm-device-secret-token',
      title: 'Holiday Notice',
      messageContent: 'Closed tomorrow',
    },
    { env, fetchFn: mixedFetch },
  );

  assert.equal(outcome.handled, true);
  assert.deepEqual(outcome.readiness, { whatsappCloud: false, whatsappWebhook: false, sms: true, push: true, email: false });
  assert.deepEqual(calls, ['https://sms.example.test/send', 'https://push.example.test/send']);
  assert.deepEqual(outcome.results, [
    { channel: 'SMS', ok: true, status: 'SENT', providerMessageId: 'sms-real-42' },
    { channel: 'PUSH', ok: false, status: 'HTTP_500', providerMessageId: null },
  ]);

  const serializedLogs = JSON.stringify(logs);
  assert.equal(serializedLogs.includes('sms-secret-999'), false);
  assert.equal(serializedLogs.includes('push-secret-888'), false);
  assert.equal(serializedLogs.includes('fcm-device-secret-token'), false);
  assert.equal(serializedLogs.includes('9876543210'), false);
  assert.equal(serializedLogs.includes('Closed tomorrow'), false);
});

test('skips sending when masked WhatsApp log row is no longer QUEUED in DB', async () => {
  let fetchCalled = false;
  const mockFetch: TransportFetchFn = async () => {
    fetchCalled = true;
    return new Response('{}', { status: 200 });
  };
  const { dataSource } = makeFakeDataSource(() => []);
  const { logger } = makeLogger();
  const dispatcher = new CoreExternalNotificationDispatcherService({ logger });
  const env = { WHATSAPP_ACCESS_TOKEN: 'tok', WHATSAPP_PHONE_NUMBER_ID: '123' };

  const outcome = await dispatcher.dispatchEvent(
    'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
    { logId: randomUUID(), libraryId: randomUUID() },
    { env, fetchFn: mockFetch, dataSource },
  );

  assert.equal(fetchCalled, false);
  assert.deepEqual(outcome.results, [
    { channel: 'WHATSAPP', ok: false, status: 'SKIPPED_NOT_QUEUED', providerMessageId: null, logUpdated: false },
  ]);
});

test('multi-channel notification dispatches EMAIL webhook when configured and fails closed when unconfigured', async () => {
  const { logger } = makeLogger();
  const dispatcher = new CoreExternalNotificationDispatcherService({ logger });
  const unconf = await dispatcher.dispatchEvent(
    'COMMUNICATION.NOTIFICATION.CREATED',
    { channels: ['EMAIL'], recipientEmail: 'member@example.com', title: 'Notice', body: 'Hello' },
    { env: {} },
  );
  assert.deepEqual(unconf.results, [
    { channel: 'EMAIL', ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null },
  ]);

  const emailFetch: TransportFetchFn = async (url, init) => {
    assert.equal(url, 'https://email.example.test/send');
    assert.deepEqual(JSON.parse(String(init?.body)), { to: 'member@example.com', subject: 'Notice', text: 'Hello' });
    return new Response(JSON.stringify({ id: 'mail-99' }), { status: 202 });
  };
  const ok = await dispatcher.dispatchEvent(
    'COMMUNICATION.NOTIFICATION.CREATED',
    { channels: ['EMAIL'], recipientEmail: 'member@example.com', title: 'Notice', body: 'Hello' },
    { env: { EMAIL_WEBHOOK_URL: 'https://email.example.test/send', EMAIL_API_KEY: 'k' }, fetchFn: emailFetch },
  );
  assert.deepEqual(ok.results, [
    { channel: 'EMAIL', ok: true, status: 'SENT', providerMessageId: 'mail-99' },
  ]);
});
