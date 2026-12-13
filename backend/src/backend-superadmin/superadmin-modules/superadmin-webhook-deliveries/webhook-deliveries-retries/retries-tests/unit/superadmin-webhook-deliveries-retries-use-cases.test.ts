// RESPONSIBILITY: Unit tests for webhook-deliveries-retries use-cases, RAG output, conflict guards, and fail-closed repository behavior.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminWebhookDeliveriesRetriesConflictException,
  SuperadminWebhookDeliveriesRetriesInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-exceptions/superadmin-webhook-deliveries-retries-exceptions.js';
import { SuperadminWebhookDeliveriesRetriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-repositories/superadmin-webhook-deliveries-retries.repository.js';
import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-services/superadmin-webhook-deliveries-retries.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.webhook_deliveries.view', 'superadmin.webhook_deliveries.retry'],
};

test('webhook-deliveries-retries increments attemptCount on retry, prevents retry on DELIVERED, and emits RAG', async () => {
  const service = new SuperadminWebhookDeliveriesRetriesService();
  service.seed([
    {
      id: 'del-1',
      endpointId: 'ep-1',
      eventType: 'INVOICE.PAID',
      status: 'FAILED',
      attemptCount: 1,
      lastAttemptAt: '2026-06-01T00:00:00.000Z',
    },
    {
      id: 'del-2',
      endpointId: 'ep-1',
      eventType: 'TENANT.CREATED',
      status: 'DELIVERED',
      attemptCount: 1,
      lastAttemptAt: '2026-06-01T00:00:00.000Z',
    },
  ]);

  const retried = await service.retry(AUTHORIZED_ACTOR, 'del-1');
  assert.equal(retried.status, 'RETRYING');
  assert.equal(retried.attemptCount, 2);

  await assert.rejects(
    () => service.retry(AUTHORIZED_ACTOR, 'del-2'),
    (err: unknown) => err instanceof SuperadminWebhookDeliveriesRetriesConflictException,
  );

  const rag = await service.list(AUTHORIZED_ACTOR, 'rag');
  assert.equal('chunks' in rag, true);
  if ('chunks' in rag) {
    assert.equal(rag.format, 'rag');
    assert.equal(rag.total, 2);
  }
});

test('webhook-deliveries-retries repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminWebhookDeliveriesRetriesRepository(undefined);
  await assert.rejects(
    () => repo.findAllAsync(),
    (err: unknown) => err instanceof SuperadminWebhookDeliveriesRetriesInternalException,
  );
  await assert.rejects(
    () => repo.findByIdAsync('del-1'),
    (err: unknown) => err instanceof SuperadminWebhookDeliveriesRetriesInternalException,
  );
});

test('webhook-deliveries-retries repository fails closed when PostgreSQL query throws', async () => {
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error('PG failure');
    },
  } as unknown as DataSource;
  const repo = new SuperadminWebhookDeliveriesRetriesRepository(failingDs);
  await assert.rejects(
    () => repo.findAllAsync(),
    (err: unknown) => err instanceof SuperadminWebhookDeliveriesRetriesInternalException,
  );
});
