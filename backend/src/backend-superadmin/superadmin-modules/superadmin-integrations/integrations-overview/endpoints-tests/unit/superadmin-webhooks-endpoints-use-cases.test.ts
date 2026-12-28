// RESPONSIBILITY: Behavioral unit tests for webhooks-endpoints registration, SSRF blocking, update, ping, RAG, audit/outbox, and fail-closed repository behavior.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminWebhooksEndpointsInternalException,
  SuperadminWebhooksEndpointsNotFoundException,
  SuperadminWebhooksEndpointsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-exceptions/superadmin-webhooks-endpoints-exceptions.js';
import { SuperadminWebhooksEndpointsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.js';
import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-services/superadmin-webhooks-endpoints.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.webhooks.endpoints.view', 'superadmin.webhooks.endpoints.manage'],
};

function createSqlFakeDataSource() {
  const rows = new Map<string, { payload: Record<string, unknown>; deleted_at: string | null }>();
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
    if (sql.includes('INSERT INTO public.superadmin_webhooks_endpoints_records')) {
      const id = String(params[0]);
      const payload = {
        id,
        library_id: params[1],
        url: params[2],
        description: params[3],
        secret_masked: params[4],
        events: JSON.parse(String(params[5])),
        enabled: params[6],
        last_delivered_at: params[7],
        success_rate: params[8],
        created_at: params[9],
      };
      rows.set(id, { payload, deleted_at: null });
      return [payload];
    }
    if (sql.includes('UPDATE public.superadmin_webhooks_endpoints_records SET deleted_at = NOW()')) {
      const id = String(params[0]);
      const existing = rows.get(id);
      if (existing && existing.deleted_at === null) {
        existing.deleted_at = new Date().toISOString();
        return [{ id }];
      }
      return [];
    }
    if (sql.includes('WHERE deleted_at IS NULL AND id = $1')) {
      const id = String(params[0]);
      const existing = rows.get(id);
      return existing && existing.deleted_at === null ? [existing.payload] : [];
    }
    if (sql.includes('FROM public.superadmin_webhooks_endpoints_records WHERE deleted_at IS NULL')) {
      return Array.from(rows.values())
        .filter((r) => r.deleted_at === null)
        .map((r) => r.payload);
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

test('webhooks-endpoints registers, updates, pings, emits RAG, and soft-deletes in PostgreSQL with audit/outbox', async () => {
  const fake = createSqlFakeDataSource();
  const repo = new SuperadminWebhooksEndpointsReadRepository(fake.ds);
  const service = new SuperadminWebhooksEndpointsService(repo);

  const ep = await service.register(AUTHORIZED_ACTOR, {
    libraryId: 'lib-1',
    url: 'https://hooks.takshila.org/events',
    description: 'Primary ERP hook',
    events: ['INVOICE.PAID'],
    enabled: true,
  });
  assert.equal(ep.enabled, true);
  assert.equal(ep.description, 'Primary ERP hook');
  assert.ok(ep.secretMasked?.startsWith('whsec_'));

  const updated = await service.update(AUTHORIZED_ACTOR, ep.id, { enabled: false });
  assert.equal(updated.id, ep.id);
  assert.equal(updated.enabled, false);

  const ping = await service.pingWebhook(AUTHORIZED_ACTOR, ep.id);
  assert.equal(ping.webhookId, ep.id);
  assert.equal(ping.statusCode, 502);
  assert.equal(ping.delivered, false);
  assert.equal(ping.verified, false);

  const rag = await service.list(AUTHORIZED_ACTOR, 'rag');
  assert.equal('chunks' in rag, true);
  if ('chunks' in rag) {
    assert.equal(rag.format, 'rag');
    assert.equal(rag.total, 1);
  }

  const deleted = await service.remove(AUTHORIZED_ACTOR, ep.id);
  assert.equal(deleted.deleted, true);
  assert.equal(fake.getAuditWrites(), 3);
  assert.equal(fake.getOutboxWrites(), 3);

  await assert.rejects(
    () => service.pingWebhook(AUTHORIZED_ACTOR, ep.id),
    (err: unknown) => err instanceof SuperadminWebhooksEndpointsNotFoundException,
  );
});

test('webhooks-endpoints blocks SSRF URLs (non-HTTPS, localhost, private/metadata IPs)', async () => {
  const fake = createSqlFakeDataSource();
  const repo = new SuperadminWebhooksEndpointsReadRepository(fake.ds);
  const service = new SuperadminWebhooksEndpointsService(repo);

  for (const unsafeUrl of [
    'http://hooks.takshila.org/events',
    'https://localhost:3000/hook',
    'https://127.0.0.1/hook',
    'https://169.254.169.254/latest/meta-data',
    'https://10.0.0.5/internal',
    'https://[::ffff:127.0.0.1]/hook',
    'https://[::ffff:7f00:1]/hook',
    'https://100.64.0.1/cgnat',
  ]) {
    await assert.rejects(
      () =>
        service.register(AUTHORIZED_ACTOR, {
          libraryId: 'lib-1',
          url: unsafeUrl,
          events: ['INVOICE.PAID'],
        }),
      (err: unknown) => err instanceof SuperadminWebhooksEndpointsValidationException,
    );
  }
});

test('webhooks-endpoints repository fails closed when DataSource is unavailable', async () => {
  const repo = new SuperadminWebhooksEndpointsReadRepository(undefined);
  await assert.rejects(
    () => repo.findAllAsync(),
    (err: unknown) => err instanceof SuperadminWebhooksEndpointsInternalException,
  );
  await assert.rejects(
    () => repo.findByIdAsync('ep-1'),
    (err: unknown) => err instanceof SuperadminWebhooksEndpointsInternalException,
  );
});

test('webhooks-endpoints repository fails closed when PostgreSQL query throws', async () => {
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error('PG failure');
    },
  } as unknown as DataSource;
  const repo = new SuperadminWebhooksEndpointsReadRepository(failingDs);
  await assert.rejects(
    () => repo.findAllAsync(),
    (err: unknown) => err instanceof SuperadminWebhooksEndpointsInternalException,
  );
});

test('webhooks-endpoints rejects hostnames that resolve to private/loopback IPs via DNS (INF-08)', async () => {
  const fake = createSqlFakeDataSource();
  const repo = new SuperadminWebhooksEndpointsReadRepository(fake.ds);
  const service = new SuperadminWebhooksEndpointsService(repo, async () => [{ address: '10.0.0.42', family: 4 }]);
  await assert.rejects(
    () =>
      service.register(AUTHORIZED_ACTOR, {
        libraryId: 'lib-1',
        url: 'https://rebind.attacker.example/hook',
        events: ['INVOICE.PAID'],
      }),
    (err: unknown) => err instanceof SuperadminWebhooksEndpointsValidationException,
  );
});
