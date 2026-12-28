// RESPONSIBILITY: Unit tests for webhook-deliveries-retries use-cases, RAG output, conflict guards, and fail-closed repository behavior.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminWebhookDeliveriesRetriesConflictException,
  SuperadminWebhookDeliveriesRetriesInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-exceptions/superadmin-webhook-deliveries-retries-exceptions.js';
import { SuperadminWebhookDeliveriesRetriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-repositories/superadmin-webhook-deliveries-retries.repository.js';
import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-services/superadmin-webhook-deliveries-retries.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.webhook_deliveries.view', 'superadmin.webhook_deliveries.retry'],
};

function createRetriesSqlFakeDataSource() {
  const rows = new Map<string, Record<string, unknown>>([
    [
      'del-1',
      {
        id: 'del-1',
        endpoint_id: 'ep-1',
        event_type: 'INVOICE.PAID',
        status: 'FAILED',
        attempt_count: 1,
        last_attempt_at: '2026-06-01T00:00:00.000Z',
        target_url: 'https://hooks.takshila.org/events',
        status_code: 500,
        error_message: 'Timeout',
      },
    ],
    [
      'del-2',
      {
        id: 'del-2',
        endpoint_id: 'ep-1',
        event_type: 'TENANT.CREATED',
        status: 'DELIVERED',
        attempt_count: 1,
        last_attempt_at: '2026-06-01T00:00:00.000Z',
      },
    ],
  ]);
  let auditWrites = 0;
  let outboxWrites = 0;

  const execQuery = async (sql: string, params: unknown[] = []): Promise<unknown[]> => {
    if (sql.includes('INSERT INTO public.audit_logs')) {
      auditWrites += 1;
      return [];
    }
    if (sql.includes('INSERT INTO public.outbox_events')) {
      outboxWrites += 1;
      return [];
    }
    if (sql.includes('INSERT INTO public.superadmin_webhook_deliveries_records')) {
      const id = String(params[0]);
      const row = {
        id,
        endpoint_id: params[1],
        event_type: params[2],
        status: params[3],
        attempt_count: params[4],
        last_attempt_at: params[5],
        target_url: params[6],
        status_code: params[7],
        error_message: params[8],
        max_attempts: params[9],
        payload_snippet: params[10],
      };
      rows.set(id, row);
      return [row];
    }
    if (sql.includes('AND id = $1')) {
      const found = rows.get(String(params[0]));
      return found ? [found] : [];
    }
    if (sql.includes('FROM public.superadmin_webhook_deliveries_records')) {
      return Array.from(rows.values());
    }
    return [];
  };

  const ds = {
    isInitialized: true,
    query: execQuery,
    transaction: async <T>(work: (manager: { query: typeof execQuery }) => Promise<T>) => work({ query: execQuery }),
  } as unknown as DataSource;

  return { ds, getAuditWrites: () => auditWrites, getOutboxWrites: () => outboxWrites };
}

test('webhook-deliveries-retries increments attemptCount on retry, prevents retry on DELIVERED, emits RAG and writes audit/outbox', async () => {
  const fake = createRetriesSqlFakeDataSource();
  const repo = new SuperadminWebhookDeliveriesRetriesRepository(fake.ds);
  const service = new SuperadminWebhookDeliveriesRetriesService(repo);

  const retried = await service.retry(AUTHORIZED_ACTOR, 'del-1');
  assert.equal(retried.status, 'RETRYING');
  assert.equal(retried.attemptCount, 2);
  assert.equal(fake.getAuditWrites(), 1);
  assert.equal(fake.getOutboxWrites(), 1);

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

test('webhook-deliveries-retries repository fails closed when DataSource is unavailable', async () => {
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

test('webhook-deliveries-retries blocks retrying DEAD_LETTER and CANCELLED deliveries (INF-08)', async () => {
  for (const status of ['DEAD_LETTER', 'CANCELLED'] as const) {
    const fakeDs = {
      isInitialized: true,
      query: async () => [{ id: 'del-x', endpoint_id: 'ep-1', event_type: 'X', status, attempt_count: 1, last_attempt_at: '2026-06-01T00:00:00.000Z' }],
    } as unknown as DataSource;
    const svc = new SuperadminWebhookDeliveriesRetriesService(new SuperadminWebhookDeliveriesRetriesRepository(fakeDs));
    await assert.rejects(
      () => svc.retry(AUTHORIZED_ACTOR, 'del-x'),
      (err: unknown) => err instanceof SuperadminWebhookDeliveriesRetriesConflictException,
    );
  }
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
