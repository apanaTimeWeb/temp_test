// RESPONSIBILITY: Behavioral unit tests for communication-notices service lifecycle, calendar date validation, and fail-closed repository.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminCommunicationNoticesInternalException,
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

test('communication-notices publishes, updates, broadcasts, soft-deletes, emits RAG, and rejects invalid dates', async () => {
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
    () =>
      service.publish(actor, {
        title: 'Invalid Date Notice',
        message: 'Should fail on rollover date',
        validTill: '2027-02-29',
        targetLibrariesCount: 1,
      }),
    SuperadminCommunicationNoticesValidationException,
  );

  const published = await service.publish(actor, {
    title: 'Scheduled Maintenance Window',
    message: 'Platform maintenance will occur Sunday 2 AM IST.',
    validTill: '2026-12-31',
    targetLibrariesCount: 42,
  });
  assert.equal(published.status, 'ACTIVE');
  assert.equal(published.postedBy, 'superadmin-1');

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

  const removed = await service.remove(actor, published.id);
  assert.equal(removed.deleted, true);
});

test('communication-notices repository uses parameterized SQL without runtime DDL and writes audit_logs + outbox_events in transaction', async () => {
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
            return [
              {
                id: params?.[0],
                title: params?.[1],
                message: params?.[2],
                valid_till: params?.[3],
                target_libraries_count: params?.[4],
                status: params?.[5],
                posted_by: params?.[6],
                created_at: params?.[7],
                last_broadcast_at: params?.[8],
              },
            ];
          }
          if (sql.includes('RETURNING id')) {
            return [{ id: params?.[0] }];
          }
          return [];
        },
      }),
  } as unknown as DataSource;

  const repo = new SuperadminCommunicationNoticesOverviewRepository(fakeDataSource);

  const rows = await repo.findAllAsync();
  assert.deepEqual(rows, []);
  assert.match(captured[0].sql, /deleted_at IS NULL/);
  assert.doesNotMatch(captured[0].sql, /CREATE TABLE|ALTER TABLE/i);

  captured.length = 0;
  const noticeId = '11111111-1111-4111-8111-111111111111';
  await repo.saveAsync(
    {
      id: noticeId,
      title: 'Audit Notice',
      message: 'Testing transactional audit and outbox persistence.',
      validTill: '2026-12-31',
      targetLibrariesCount: 3,
      status: 'ACTIVE',
      postedBy: 'superadmin-1',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      actorId: 'superadmin-1',
      actorRole: 'SUPERADMIN',
      operation: 'COMMUNICATION.NOTICE.CREATED',
      oldValue: null,
      newValue: { id: noticeId },
    },
  );
  assert.ok(captured.some((q) => q.sql.includes('INSERT INTO public.superadmin_communication_notices_records')));
  assert.ok(captured.some((q) => /INSERT INTO public\.audit_logs[\s\S]*operation,\s*occurred_at,\s*outcome,\s*resource_type,\s*resource_id,\s*request_id/i.test(q.sql)));
  assert.ok(captured.some((q) => /INSERT INTO public\.outbox_events[\s\S]*event_id,\s*event_type,\s*aggregate_id,\s*payload,\s*schema_version/i.test(q.sql)));
});
