// RESPONSIBILITY: Behavioral unit tests for communication-notices service lifecycle, calendar dates, RBAC, soft-delete protection, exceptions, interceptors, and fail-closed repository.

import assert from 'node:assert/strict';
import test from 'node:test';

import { INTERCEPTORS_METADATA } from '@nestjs/common/constants.js';
import type { DataSource } from 'typeorm';

import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { SuperadminCommunicationNoticesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-controllers/superadmin-communication-notices-command.controller.js';
import { SuperadminCommunicationNoticesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-controllers/superadmin-communication-notices-query.controller.js';
import {
  SuperadminCommunicationNoticesForbiddenException,
  SuperadminCommunicationNoticesInternalException,
  SuperadminCommunicationNoticesNotFoundException,
  SuperadminCommunicationNoticesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-exceptions/superadmin-communication-notices-exceptions.js';
import { SuperadminCommunicationNoticesOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview.repository.js';
import {
  type CommunicationNoticeRecord,
  SuperadminCommunicationNoticesService,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

function createInMemoryNoticesRepoDouble(): SuperadminCommunicationNoticesOverviewRepository {
  const store = new Map<string, CommunicationNoticeRecord>();
  return {
    findAllAsync: async () => Array.from(store.values()),
    findByIdAsync: async (id: string) => store.get(id),
    softDeleteAsync: async (id: string) => store.delete(id),
    saveAsync: async (record: CommunicationNoticeRecord) => {
      store.set(record.id, record);
      return record;
    },
  } as unknown as SuperadminCommunicationNoticesOverviewRepository;
}

test('communication-notices publishes, updates, broadcasts, soft-deletes, emits RAG, enforces RBAC, and rejects invalid/empty payloads', async () => {
  const service = new SuperadminCommunicationNoticesService(createInMemoryNoticesRepoDouble());
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [
      'superadmin.communication.notices.view',
      'superadmin.communication.notices.create',
      'superadmin.communication.notices.update',
      'superadmin.communication.notices.delete',
    ],
  };

  await assert.rejects(
    () => service.list({ ...actor, roleId: 'MEMBER' }),
    /FORBIDDEN/,
  );

  await assert.rejects(
    () =>
      service.publish(actor, {
        title: 'Invalid Date Notice',
        message: 'Should fail on rollover date',
        validTill: '2027-02-29',
        targetLibrariesCount: 1,
      }),
    (err: unknown) => {
      assert.ok(err instanceof SuperadminCommunicationNoticesValidationException);
      assert.doesNotMatch(err.message, /^\[/);
      assert.match(err.message, /validTill/);
      return true;
    },
  );

  const published = await service.publish(actor, {
    title: 'Scheduled Maintenance Window',
    message: 'Platform maintenance will occur Sunday 2 AM IST.',
    validTill: '2026-12-31',
    priority: 'URGENT',
    category: 'Maintenance',
    targetLibrariesCount: 42,
  });
  assert.equal(published.status, 'ACTIVE');
  assert.equal(published.priority, 'URGENT');
  assert.equal(published.category, 'Maintenance');
  assert.equal(published.postedBy, 'superadmin-1');

  await assert.rejects(
    () => service.update(actor, published.id, {}),
    SuperadminCommunicationNoticesValidationException,
  );

  const pastNotice = await service.publish(actor, {
    title: 'Expired Window Check',
    message: 'Notice whose expiry date is in the past.',
    validTill: '2020-01-01',
    targetLibrariesCount: 1,
  });
  assert.equal(pastNotice.status, 'EXPIRED');

  const updated = await service.update(actor, published.id, { title: 'Updated Maintenance Window' });
  assert.equal(updated.title, 'Updated Maintenance Window');

  const broadcasted = await service.broadcast(actor, published.id);
  assert.ok(broadcasted.lastBroadcastAt);

  const rag = await service.list(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Updated Maintenance Window/);

  const emailNotice = await service.publish(actor, {
    title: 'RAG Email Redaction Test',
    message: 'Ensures email fallback author never leaks in RAG output.',
    validTill: '2026-12-31',
    targetLibrariesCount: 1,
  });
  await service.update(actor, emailNotice.id, { postedByName: 'secret-owner@example.com' } as never).catch(() => {});
  const redactedRag = await new SuperadminCommunicationNoticesService({
    findAllAsync: async () => [{ ...emailNotice, postedByName: 'secret-owner@example.com' }],
  } as unknown as SuperadminCommunicationNoticesOverviewRepository).list(actor, 'rag');
  assert.ok('format' in redactedRag && !redactedRag.document.includes('secret-owner@example.com'));

  const removed = await service.remove(actor, published.id);
  assert.equal(removed.deleted, true);
});

test('communication-notices repository blocks soft-delete resurrection, bounds list queries, checks deleted_at on users, and writes audit/outbox atomically', async () => {
  const uninitRepo = new SuperadminCommunicationNoticesOverviewRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.findAllAsync(), SuperadminCommunicationNoticesInternalException);

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const fakeDataSource = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      return [];
    },
    transaction: async <T>(work: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<T>) =>
      work({
        query: async (sql: string, params?: unknown[]) => {
          captured.push({ sql, params });
          if (sql.includes('INSERT INTO public.superadmin_communication_notices_records') && sql.includes('RETURNING ')) {
            return [{ id: params?.[0], title: params?.[1], message: params?.[2], valid_till: params?.[3], priority: params?.[4], category: params?.[5], target_libraries_count: params?.[6], audience_scope: params?.[7], target_library_ids: params?.[8], target_roles: params?.[9], delivery_channels: params?.[10], status: params?.[11], posted_by: params?.[12], created_at: params?.[13], last_broadcast_at: params?.[14] }];
          }
          if (sql.includes('FROM public.users WHERE id = $1::uuid')) {
            return [{ id: params?.[0], author_name: 'E2E Super Admin' }];
          }
          if (sql.includes('RETURNING id')) return [{ id: params?.[0] }];
          return [];
        },
      }),
  } as unknown as DataSource;

  const repo = new SuperadminCommunicationNoticesOverviewRepository(fakeDataSource);
  assert.deepEqual(await repo.findAllAsync(), []);
  assert.match(captured[0].sql, /n\.deleted_at IS NULL ORDER BY n\.updated_at DESC, n\.id DESC LIMIT 200/);
  assert.match(captured[0].sql, /LEFT JOIN public\.users u/);
  assert.doesNotMatch(captured[0].sql, /CREATE TABLE|ALTER TABLE/i);

  captured.length = 0;
  const noticeId = '11111111-1111-4111-8111-111111111111';
  const actorUuid = '22222222-2222-4222-8222-222222222222';
  const savedWithAuthor = await repo.saveAsync(
    { id: noticeId, title: 'Audit Notice', message: 'Testing transactional audit and outbox persistence.', validTill: '2026-12-31', priority: 'EMERGENCY', category: 'Security Alert', targetLibrariesCount: 3, audienceScope: 'ALL_LIBRARIES', targetLibraryIds: [], targetRoles: ['ADMIN'], deliveryChannels: ['IN_APP'], status: 'ACTIVE', postedBy: actorUuid, createdAt: '2026-01-01T00:00:00.000Z' },
    { actorId: actorUuid, actorRole: 'SUPERADMIN', operation: 'COMMUNICATION.NOTICE.CREATED', oldValue: null, newValue: { id: noticeId } },
  );
  assert.equal(savedWithAuthor.priority, 'EMERGENCY');
  assert.equal(savedWithAuthor.postedByName, 'E2E Super Admin');
  const saveQ = captured.find((q) => q.sql.includes('INSERT INTO public.superadmin_communication_notices_records'));
  assert.ok(saveQ);
  assert.doesNotMatch(saveQ.sql, /deleted_at\s*=\s*NULL/);
  assert.match(saveQ.sql, /WHERE public\.superadmin_communication_notices_records\.deleted_at IS NULL/);
  const userLookup = captured.find((q) => q.sql.includes('FROM public.users'));
  assert.ok(userLookup);
  assert.match(userLookup.sql, /deleted_at IS NULL/);
  assert.ok(captured.some((q) => /INSERT INTO public\.audit_logs[\s\S]*operation,\s*occurred_at,\s*outcome,\s*resource_type,\s*resource_id,\s*request_id/i.test(q.sql)));
  assert.ok(captured.some((q) => /INSERT INTO public\.outbox_events[\s\S]*event_id,\s*event_type,\s*aggregate_id,\s*payload,\s*schema_version/i.test(q.sql)));

  // Soft-deleted / 0-row ON CONFLICT must throw NotFoundException instead of returning fake saved record
  const zeroRowDs = {
    isInitialized: true,
    transaction: async <T>(work: (manager: { query: () => Promise<unknown[]> }) => Promise<T>) =>
      work({ query: async () => [] }),
  } as unknown as DataSource;
  const zeroRepo = new SuperadminCommunicationNoticesOverviewRepository(zeroRowDs);
  await assert.rejects(
    () =>
      zeroRepo.saveAsync(
        { id: noticeId, title: 'Deleted Notice', message: 'Should never resurrect.', validTill: '2026-12-31', priority: 'STANDARD', category: 'Operational Bulletin', targetLibrariesCount: 1, audienceScope: 'ALL_LIBRARIES', targetLibraryIds: [], targetRoles: ['ADMIN', 'MANAGER'], deliveryChannels: ['IN_APP'], status: 'ACTIVE', createdAt: '2026-01-01T00:00:00.000Z' },
        { actorId: actorUuid, actorRole: 'SUPERADMIN', operation: 'COMMUNICATION.NOTICE.UPDATED', oldValue: null, newValue: null },
      ),
    SuperadminCommunicationNoticesNotFoundException,
  );
});

test('typed exceptions expose errorCode/messageKey and controllers bind SuperadminResponseInterceptor', () => {
  assert.equal(new SuperadminCommunicationNoticesForbiddenException().errorCode, 'COMMUNICATION.NOTICES.FORBIDDEN');
  assert.equal(new SuperadminCommunicationNoticesValidationException().messageKey, 'errors.validation_failed');
  assert.equal(new SuperadminCommunicationNoticesNotFoundException('n-1').errorCode, 'COMMUNICATION.NOTICES.NOT_FOUND');
  assert.equal(new SuperadminCommunicationNoticesInternalException().messageKey, 'errors.internal_error');

  for (const ctrl of [SuperadminCommunicationNoticesCommandController, SuperadminCommunicationNoticesQueryController]) {
    const interceptors = Reflect.getMetadata(INTERCEPTORS_METADATA, ctrl) as unknown[];
    assert.ok(Array.isArray(interceptors) && interceptors.includes(SuperadminResponseInterceptor));
  }
});
