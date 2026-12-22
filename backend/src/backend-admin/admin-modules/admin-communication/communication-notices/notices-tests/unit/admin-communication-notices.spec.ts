// RESPONSIBILITY: Unit specification covering 8 states, tenant-tz activeOnly, local DATE formatting, channel allowlist, FOR UPDATE, audit/outbox, and broadcast.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  ADMIN_COMMUNICATION_NOTICES_EVENTS,
  ADMIN_COMMUNICATION_NOTICES_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import {
  AdminCommunicationNoticesNotFoundException,
  AdminCommunicationNoticesTransactionFailedException,
  AdminCommunicationNoticesUnauthorizedException,
  AdminCommunicationNoticesValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-exceptions/admin-communication-notices.exceptions.js';
import {
  escapeLikePattern,
  formatNoticeDateOnly,
  isValidCalendarDate,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices.mapper.js';
import { mapAdminCommunicationNoticesListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices-rag.mapper.js';
import { AdminCommunicationNoticesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices.repository.js';
import { AdminCommunicationNoticesService } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices.service.js';
import { ADMINCOMMUNICATIONNOTICES_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-tests/fixtures/admin-communication-notices-8states.fixture.js';
import { createAdminCommunicationNoticesHarness } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-tests/harness/admin-communication-notices.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const NOTICE_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: NOTICE_ID,
    library_id: LIBRARY_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Karol Bagh Central',
    superadmin_notice_id: null,
    title: 'Emergency Closure',
    message: 'Closed today due to maintenance',
    valid_till: new Date(2026, 11, 31),
    priority: 'EMERGENCY',
    channels: ['WHATSAPP', 'SMS'],
    created_at: '2026-06-01T10:00:00.000Z',
    updated_at: '2026-06-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('AdminCommunicationNotices unit suite', () => {
  it('provides all 8 canonical fixture states, harness, and RAG projection', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONNOTICES_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONNOTICES_8_STATES.empty.total, 0);
    const meta = createAdminCommunicationNoticesHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    const rag = mapAdminCommunicationNoticesListToRag(ADMINCOMMUNICATIONNOTICES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-communication-notices');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('formats pg local-midnight DATE objects cleanly, validates calendar dates, and escapes LIKE wildcards', () => {
    assert.equal(formatNoticeDateOnly(new Date(2026, 11, 31)), '2026-12-31');
    assert.equal(formatNoticeDateOnly('2026-12-31T00:00:00Z'), '2026-12-31');
    assert.equal(isValidCalendarDate('2026-12-31'), true);
    assert.equal(isValidCalendarDate('2026-02-31'), false);
    assert.equal(escapeLikePattern('100%_\\x'), '100\\%\\_\\\\x');
  });

  it('fails closed on invalid libraryId, uses tenant-tz activeOnly, escapes wildcards, and sorts deterministically', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 15 }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminCommunicationNoticesService({ isInitialized: true, manager } as unknown as DataSource, new AdminCommunicationNoticesRepository());

    await assert.rejects(() => service.listNotices(undefined), (e: unknown) => e instanceof AdminCommunicationNoticesValidationException);

    const res = await service.listNotices(LIBRARY_ID, BRANCH_ID, 'URGENT', 'true', 2, 10, '50%_holiday');
    assert.equal(res.meta?.total, 15);
    assert.equal(calls[0]?.params?.[3], 'Asia/Kolkata');
    assert.equal(calls[0]?.params?.[4], '%50\\%\\_holiday%');
    assert.ok(calls[0]?.sql.includes('public.libraries'));
    assert.ok(calls[0]?.sql.includes('l.deleted_at IS NULL'));
    assert.ok(calls[0]?.sql.includes('$4::text'));
    assert.equal(calls[0]?.sql.includes("'Asia/Kolkata'"), false);
    assert.ok(calls[1]?.sql.includes("ESCAPE '\\'"));
    assert.ok(calls[1]?.sql.includes('ORDER BY n.created_at DESC, n.id DESC'));
  });

  it('validates actor, calendar date, channel allowlist, and empty update patch', async () => {
    const ds = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    await assert.rejects(
      () => service.createNotice(LIBRARY_ID, { branchId: BRANCH_ID, title: 'Hi', message: 'Body', validTill: '2026-12-31' }),
      (e: unknown) => e instanceof AdminCommunicationNoticesUnauthorizedException,
    );
    await assert.rejects(
      () => service.createNotice(LIBRARY_ID, { branchId: BRANCH_ID, title: 'Hi', message: 'Body', validTill: '2026-02-31' }, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesValidationException,
    );
    await assert.rejects(
      () => service.createNotice(LIBRARY_ID, { branchId: BRANCH_ID, title: 'Hi', message: 'Body', validTill: '2026-12-31', channels: ['TELEGRAM'] }, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesValidationException,
    );
    await assert.rejects(
      () => service.updateNotice(LIBRARY_ID, NOTICE_ID, {}, undefined, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesValidationException,
    );
  });

  it('creates, updates, broadcasts, and soft-deletes notices inside transactions with FOR UPDATE, audit_logs, and outbox_events', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    let txCount = 0;
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_notices')) return [makeRow()];
        if (sql.includes('FOR UPDATE OF n')) return [makeRow()];
        if (sql.includes('SET branch_id = COALESCE')) return [makeRow({ title: 'Updated Closure' })];
        if (sql.includes('RETURNING id::text AS id')) {
          return [{ id: NOTICE_ID, branch_id: BRANCH_ID, title: 'Updated Closure', channels: ['WHATSAPP'], updated_at: '2026-06-01T11:00:00.000Z' }];
        }
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.admin_members')) return [{ total: 42 }];
        if (sql.includes('SET deleted_at = NOW()')) return [{ id: NOTICE_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => { txCount += 1; return cb(manager); } } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    const created = await service.createNotice(LIBRARY_ID, {
      branchId: BRANCH_ID, title: 'Emergency Closure', message: 'Closed today', validTill: '2026-12-31', priority: 'EMERGENCY', channels: ['whatsapp', 'sms'],
    }, ACTOR);
    assert.equal(created.message, ADMIN_COMMUNICATION_NOTICES_MESSAGES.CREATED);
    assert.equal(created.data.validTill, '2026-12-31');
    assert.deepEqual(created.data.channels, ['WHATSAPP', 'SMS']);

    const updated = await service.updateNotice(LIBRARY_ID, NOTICE_ID, { branchId: BRANCH_ID, title: 'Updated Closure' }, undefined, ACTOR);
    assert.equal(updated.data.title, 'Updated Closure');

    const broadcasted = await service.broadcastNotice(LIBRARY_ID, NOTICE_ID, undefined, ACTOR);
    assert.equal(broadcasted.data.recipientCount, 42);

    const deleted = await service.deleteNotice(LIBRARY_ID, NOTICE_ID, undefined, ACTOR);
    assert.equal(deleted.data.id, NOTICE_ID);
    assert.equal(txCount, 4);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF n')));
    for (const ev of Object.values(ADMIN_COMMUNICATION_NOTICES_EVENTS)) {
      assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[4] === ev));
      assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ev));
    }

    const missingDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(missingDs.manager) } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationNoticesService(missingDs, new AdminCommunicationNoticesRepository()).broadcastNotice(LIBRARY_ID, NOTICE_ID, undefined, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesNotFoundException,
    );

    const failDs = { isInitialized: true, manager: { query: async () => { throw new Error('raw sql secret'); } } } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationNoticesService(failDs, new AdminCommunicationNoticesRepository()).listNotices(LIBRARY_ID),
      (e: unknown) => e instanceof AdminCommunicationNoticesTransactionFailedException && !e.message.includes('raw sql'),
    );
  });
});
