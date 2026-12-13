// RESPONSIBILITY: Unit tests for webhooks-endpoints registration, SSRF blocking, update, ping, RAG, and fail-closed repository behavior.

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

test('webhooks-endpoints registers, updates, pings, emits RAG, and soft-deletes', async () => {
  const service = new SuperadminWebhooksEndpointsService();
  service.seed([]);

  const ep = await service.register(AUTHORIZED_ACTOR, {
    libraryId: 'lib-1',
    url: 'https://hooks.takshila.org/events',
    events: ['INVOICE.PAID'],
    enabled: true,
  });
  assert.equal(ep.enabled, true);

  const updated = await service.update(AUTHORIZED_ACTOR, ep.id, { enabled: false });
  assert.equal(updated.id, ep.id);
  assert.equal(updated.enabled, false);

  const ping = await service.pingWebhook(AUTHORIZED_ACTOR, ep.id);
  assert.equal(ping.webhookId, ep.id);

  const rag = await service.list(AUTHORIZED_ACTOR, 'rag');
  assert.equal('chunks' in rag, true);
  if ('chunks' in rag) {
    assert.equal(rag.format, 'rag');
    assert.equal(rag.total, 1);
  }

  const deleted = await service.remove(AUTHORIZED_ACTOR, ep.id);
  assert.equal(deleted.deleted, true);

  await assert.rejects(
    () => service.pingWebhook(AUTHORIZED_ACTOR, ep.id),
    (err: unknown) => err instanceof SuperadminWebhooksEndpointsNotFoundException,
  );
});

test('webhooks-endpoints blocks SSRF URLs (non-HTTPS, localhost, private/metadata IPs)', async () => {
  const service = new SuperadminWebhooksEndpointsService();
  service.seed([]);

  for (const unsafeUrl of [
    'http://hooks.takshila.org/events',
    'https://localhost:3000/hook',
    'https://127.0.0.1/hook',
    'https://169.254.169.254/latest/meta-data',
    'https://10.0.0.5/internal',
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

test('webhooks-endpoints repository fails closed when DataSource is unavailable and not seeded', async () => {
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
