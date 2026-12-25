// RESPONSIBILITY: Unit tests for Meta WhatsApp webhook controller and forward-only delivery status sync service.
// FLOW: tsx --test -> core-whatsapp-webhook.test.ts

import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import {
  BadRequestException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { CoreWhatsappWebhookController } from '@/core/notifications/controllers/core-whatsapp-webhook.controller.js';
import {
  CoreWhatsappWebhookService,
  canTransitionWhatsappStatus,
  extractWhatsappStatusEvents,
  mapMetaDeliveryStatus,
} from '@/core/notifications/services/core-whatsapp-webhook.service.js';

interface MockLogRow {
  readonly id: string;
  readonly providerMessageId: string;
  status: string;
  errorMessage: string | null;
  deletedAt: Date | null;
  revision: number;
}

function sign(rawBody: Buffer, secret: string): string {
  return `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
}

function withEnv(vars: Readonly<Record<string, string | undefined>>, fn: () => Promise<void> | void): Promise<void> {
  const prev: Record<string, string | undefined> = {};
  for (const key of Object.keys(vars)) {
    prev[key] = process.env[key];
    if (vars[key] === undefined) delete process.env[key];
    else process.env[key] = vars[key];
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const key of Object.keys(prev)) {
        if (prev[key] === undefined) delete process.env[key];
        else process.env[key] = prev[key];
      }
    });
}

function createStatefulDataSource(rows: MockLogRow[]): {
  readonly dataSource: DataSource;
  readonly calls: Array<{ readonly sql: string; readonly params: readonly unknown[] }>;
} {
  const calls: Array<{ readonly sql: string; readonly params: readonly unknown[] }> = [];
  const dataSource = {
    isInitialized: true,
    async query(sql: string, params: readonly unknown[] = []): Promise<unknown> {
      calls.push({ sql, params });
      const [providerMessageId, nextStatus, errorMessage, allowedPrior] = params as [
        string,
        string,
        string | null,
        string[],
      ];
      const matched: Array<{ id: string }> = [];
      for (const row of rows) {
        if (
          row.providerMessageId === providerMessageId &&
          row.deletedAt === null &&
          allowedPrior.includes(row.status)
        ) {
          row.status = nextStatus;
          if (nextStatus === 'FAILED' && errorMessage !== null) row.errorMessage = errorMessage;
          row.revision += 1;
          matched.push({ id: row.id });
        }
      }
      return [matched, matched.length];
    },
  } as unknown as DataSource;
  return { dataSource, calls };
}

function statusPayload(statuses: readonly Record<string, unknown>[]): Buffer {
  return Buffer.from(
    JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ id: 'ent-1', changes: [{ field: 'messages', value: { statuses } }] }],
    }),
    'utf8',
  );
}

test('GET challenge fails closed when unconfigured or invalid, and echoes challenge when valid', async () => {
  const controller = new CoreWhatsappWebhookController(new CoreWhatsappWebhookService());

  await withEnv({ WHATSAPP_WEBHOOK_VERIFY_TOKEN: undefined }, () => {
    assert.throws(
      () => controller.verifyChallenge('subscribe', 'tok', 'chal-1'),
      ServiceUnavailableException,
    );
  });

  await withEnv({ WHATSAPP_WEBHOOK_VERIFY_TOKEN: '   ' }, () => {
    assert.throws(
      () => controller.verifyChallenge('subscribe', 'tok', 'chal-1'),
      ServiceUnavailableException,
    );
  });

  await withEnv({ WHATSAPP_WEBHOOK_VERIFY_TOKEN: 'verify-secret-123' }, () => {
    assert.throws(
      () => controller.verifyChallenge('subscribe', 'wrong-token', 'chal-1'),
      ForbiddenException,
    );
    assert.throws(
      () => controller.verifyChallenge('unsubscribe', 'verify-secret-123', 'chal-1'),
      ForbiddenException,
    );
    assert.throws(
      () => controller.verifyChallenge('subscribe', 'verify-secret-123', undefined),
      ForbiddenException,
    );
    assert.throws(
      () => controller.verifyChallenge('subscribe', ['verify-secret-123'], 'chal-1'),
      ForbiddenException,
    );
    assert.equal(
      controller.verifyChallenge('subscribe', 'verify-secret-123', 'raw-challenge-999'),
      'raw-challenge-999',
    );
  });
});

test('POST webhook fails closed on missing secret, missing rawBody, invalid signature, and bad JSON', async () => {
  const { dataSource, calls } = createStatefulDataSource([]);
  const controller = new CoreWhatsappWebhookController(new CoreWhatsappWebhookService(dataSource));
  const rawBody = statusPayload([{ id: 'wamid.1', status: 'delivered' }]);

  await withEnv(
    { WHATSAPP_WEBHOOK_APP_SECRET: undefined, WHATSAPP_APP_SECRET: undefined },
    async () => {
      await assert.rejects(
        () =>
          controller.receiveWebhook({
            rawBody,
            headers: { 'x-hub-signature-256': sign(rawBody, 'any') },
          }),
        ServiceUnavailableException,
      );
    },
  );

  await withEnv({ WHATSAPP_WEBHOOK_APP_SECRET: 'meta-secret' }, async () => {
    await assert.rejects(
      () =>
        controller.receiveWebhook({
          rawBody: undefined,
          body: JSON.parse(rawBody.toString('utf8')),
          headers: { 'x-hub-signature-256': sign(rawBody, 'meta-secret') },
        } as Parameters<CoreWhatsappWebhookController['receiveWebhook']>[0]),
      BadRequestException,
    );

    await assert.rejects(
      () =>
        controller.receiveWebhook({
          rawBody: rawBody.toString('utf8'),
          headers: { 'x-hub-signature-256': sign(rawBody, 'meta-secret') },
        }),
      BadRequestException,
    );

    await assert.rejects(
      () => controller.receiveWebhook({ rawBody, headers: {} }),
      UnauthorizedException,
    );

    await assert.rejects(
      () =>
        controller.receiveWebhook({
          rawBody,
          headers: { 'x-hub-signature-256': sign(Buffer.from('{}', 'utf8'), 'meta-secret') },
        }),
      UnauthorizedException,
    );

    const invalidJson = Buffer.from('{not-json', 'utf8');
    await assert.rejects(
      () =>
        controller.receiveWebhook({
          rawBody: invalidJson,
          headers: { 'x-hub-signature-256': sign(invalidJson, 'meta-secret') },
        }),
      BadRequestException,
    );
  });

  assert.equal(calls.length, 0);
});

test('POST webhook verifies HMAC (including legacy env) and updates matched rows forward-only', async () => {
  const rows: MockLogRow[] = [
    { id: 'log-1', providerMessageId: 'wamid.100', status: 'QUEUED', errorMessage: null, deletedAt: null, revision: 0 },
    { id: 'log-2', providerMessageId: 'wamid.200', status: 'FAILED', errorMessage: 'Rate limit', deletedAt: null, revision: 1 },
    { id: 'log-3', providerMessageId: 'wamid.300', status: 'QUEUED', errorMessage: null, deletedAt: new Date(), revision: 0 },
  ];
  const { dataSource, calls } = createStatefulDataSource(rows);
  const controller = new CoreWhatsappWebhookController(new CoreWhatsappWebhookService(dataSource));

  await withEnv({ WHATSAPP_WEBHOOK_APP_SECRET: 'primary-secret', WHATSAPP_APP_SECRET: undefined }, async () => {
    const body1 = statusPayload([
      { id: 'wamid.100', status: 'sent' },
      { id: 'wamid.200', status: 'sent' },
      { id: 'wamid.300', status: 'delivered' },
    ]);
    const res1 = await controller.receiveWebhook({
      rawBody: body1,
      headers: { 'x-hub-signature-256': sign(body1, 'primary-secret') },
    });
    assert.deepEqual(res1, { received: true, updated: 1 });
    assert.equal(rows[0].status, 'SENT');
    assert.equal(rows[0].revision, 1);
    assert.equal(rows[1].status, 'FAILED');
    assert.equal(rows[1].errorMessage, 'Rate limit');
    assert.equal(rows[1].revision, 1);
    assert.equal(rows[2].status, 'QUEUED');

    const body2 = statusPayload([
      { id: 'wamid.100', status: 'delivered' },
      { id: 'wamid.100', status: 'failed', errors: [{ title: 'Late failure' }] },
      { id: 'wamid.100', status: 'read' },
      { id: 'wamid.100', status: 'sent' },
    ]);
    const res2 = await controller.receiveWebhook({
      rawBody: body2,
      headers: { 'x-hub-signature-256': sign(body2, 'primary-secret') },
    });
    assert.deepEqual(res2, { received: true, updated: 2 });
    assert.equal(rows[0].status, 'READ');
    assert.equal(rows[0].errorMessage, null);
    assert.equal(rows[0].revision, 3);
  });

  await withEnv({ WHATSAPP_WEBHOOK_APP_SECRET: undefined, WHATSAPP_APP_SECRET: 'legacy-secret' }, async () => {
    rows.push({
      id: 'log-4',
      providerMessageId: 'wamid.400',
      status: 'SENT',
      errorMessage: null,
      deletedAt: null,
      revision: 1,
    });
    const body3 = statusPayload([
      { id: 'wamid.400', status: 'failed', errors: [{ title: 'Recipient unreachable' }] },
    ]);
    const res3 = await controller.receiveWebhook({
      rawBody: body3,
      headers: { 'x-hub-signature-256': sign(body3, 'legacy-secret') },
    });
    assert.deepEqual(res3, { received: true, updated: 1 });
    assert.equal(rows[3].status, 'FAILED');
    assert.equal(rows[3].errorMessage, 'Recipient unreachable');
  });

  assert.ok(calls.every((call) => call.sql.includes('deleted_at IS NULL')));
  assert.ok(calls.every((call) => call.sql.includes('provider_message_id = $1')));
});

test('service helpers enforce forward-only transitions and gracefully no-op without DataSource', async () => {
  assert.equal(mapMetaDeliveryStatus('sent'), 'SENT');
  assert.equal(mapMetaDeliveryStatus('DELIVERED'), 'DELIVERED');
  assert.equal(mapMetaDeliveryStatus(' read '), 'READ');
  assert.equal(mapMetaDeliveryStatus('failed'), 'FAILED');
  assert.equal(mapMetaDeliveryStatus('unknown'), null);

  assert.equal(canTransitionWhatsappStatus('QUEUED', 'SENT'), true);
  assert.equal(canTransitionWhatsappStatus('SENT', 'DELIVERED'), true);
  assert.equal(canTransitionWhatsappStatus('DELIVERED', 'READ'), true);
  assert.equal(canTransitionWhatsappStatus('QUEUED', 'FAILED'), true);
  assert.equal(canTransitionWhatsappStatus('SENT', 'FAILED'), true);
  assert.equal(canTransitionWhatsappStatus('FAILED', 'SENT'), false);
  assert.equal(canTransitionWhatsappStatus('FAILED', 'DELIVERED'), false);
  assert.equal(canTransitionWhatsappStatus('FAILED', 'READ'), false);
  assert.equal(canTransitionWhatsappStatus('DELIVERED', 'FAILED'), false);
  assert.equal(canTransitionWhatsappStatus('READ', 'DELIVERED'), false);

  assert.deepEqual(extractWhatsappStatusEvents({}), []);
  const uninitializedService = new CoreWhatsappWebhookService({ isInitialized: false } as DataSource);
  const raw = JSON.parse(statusPayload([{ id: 'wamid.x', status: 'delivered' }]).toString('utf8'));
  assert.deepEqual(await uninitializedService.syncDeliveryStatuses(raw), { updated: 0 });
  assert.deepEqual(await new CoreWhatsappWebhookService().syncDeliveryStatuses(raw), { updated: 0 });
});
