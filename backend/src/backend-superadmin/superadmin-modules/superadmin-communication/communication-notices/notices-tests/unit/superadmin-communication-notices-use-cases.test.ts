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

test('communication-notices repository uses parameterized SQL without runtime DDL and fails closed when DataSource unavailable', async () => {
  const uninitRepo = new SuperadminCommunicationNoticesOverviewRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.findAllAsync(), SuperadminCommunicationNoticesInternalException);

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const repo = new SuperadminCommunicationNoticesOverviewRepository({
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      return [];
    },
  } as unknown as DataSource);

  const rows = await repo.findAllAsync();
  assert.deepEqual(rows, []);
  assert.match(captured[0].sql, /deleted_at IS NULL/);
  assert.doesNotMatch(captured[0].sql, /CREATE TABLE|ALTER TABLE/i);
});
