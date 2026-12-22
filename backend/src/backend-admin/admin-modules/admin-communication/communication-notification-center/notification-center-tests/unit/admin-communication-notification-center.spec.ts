// RESPONSIBILITY: Unit specification covering 8 states, safe actionLink, LIKE escaping, FOR UPDATE, audit/outbox, and tenant safety.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  ADMIN_NOTIFICATION_CENTER_EVENTS,
  ADMIN_NOTIFICATION_CENTER_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';
import {
  AdminNotificationCenterNotFoundException,
  AdminNotificationCenterTransactionFailedException,
  AdminNotificationCenterUnauthorizedException,
  AdminNotificationCenterValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-exceptions/admin-communication-notification-center.exceptions.js';
import {
  escapeLikePattern,
  isSafeActionLink,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center.mapper.js';
import { mapAdminCommunicationNotificationCenterListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center-rag.mapper.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';
import { ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-tests/fixtures/admin-communication-notification-center-8states.fixture.js';
import { createAdminCommunicationNotificationCenterHarness } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-tests/harness/admin-communication-notification-center.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const NOTIF_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: NOTIF_ID,
    library_id: LIBRARY_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Karol Bagh Central',
    title: 'Overdue Renewal',
    message: '2 accounts need follow-up',
    category: 'Finance',
    priority: 'URGENT',
    icon: 'bell',
    action_link: '/admin/admin_finance/finance_payments',
    is_read: false,
    created_at: '2026-06-01T10:00:00.000Z',
    updated_at: '2026-06-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('AdminCommunicationNotificationCenter unit suite', () => {
  it('provides all 8 canonical fixture states, harness, and RAG projection', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.empty.total, 0);
    const meta = createAdminCommunicationNotificationCenterHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    const rag = mapAdminCommunicationNotificationCenterListToRag(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-communication-notification-center');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('validates safe actionLink schemes and escapes LIKE wildcards', () => {
    assert.equal(isSafeActionLink('/admin/admin_finance/finance_payments'), true);
    assert.equal(isSafeActionLink('https://example.com/notice'), true);
    assert.equal(isSafeActionLink('javascript:alert(1)'), false);
    assert.equal(isSafeActionLink('data:text/html,hi'), false);
    assert.equal(isSafeActionLink('//evil.com/phish'), false);
    assert.equal(escapeLikePattern('50%_\\x'), '50\\%\\_\\\\x');
  });

  it('fails closed on invalid libraryId, escapes search wildcards, and sorts deterministically', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminCommunicationNotificationCenterService({ isInitialized: true, manager } as unknown as DataSource, new AdminCommunicationNotificationCenterRepository());

    await assert.rejects(() => service.listNotifications(undefined), AdminNotificationCenterValidationException);

    const res = await service.listNotifications(LIBRARY_ID, undefined, undefined, undefined, 'true', 2, 10, '50%_overdue', 'true');
    assert.equal(res.meta?.total, 1);
    assert.equal(queries[0]?.params[0], LIBRARY_ID);
    assert.deepEqual(queries[0]?.params[1], ['HIGH', 'URGENT']);
    assert.equal(queries[0]?.params[2], '%50\\%\\_overdue%');
    assert.ok(queries[0]?.sql.includes('ANY($2::public.admin_notifications_priority_enum[])'));
    assert.ok(queries[0]?.sql.includes("ESCAPE '\\'"));
    assert.ok(queries[1]?.sql.includes('ORDER BY n.created_at DESC, n.id DESC'));
  });

  it('rejects unauthenticated actors and unsafe actionLink URLs', async () => {
    const ds = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    const service = new AdminCommunicationNotificationCenterService(ds, new AdminCommunicationNotificationCenterRepository());

    await assert.rejects(
      () => service.createNotification(LIBRARY_ID, { branchId: BRANCH_ID, title: 'Hi', message: 'Body' }),
      AdminNotificationCenterUnauthorizedException,
    );
    await assert.rejects(
      () => service.createNotification(LIBRARY_ID, { branchId: BRANCH_ID, title: 'Hi', message: 'Body', actionLink: 'javascript:alert(1)' }, ACTOR),
      AdminNotificationCenterValidationException,
    );
  });

  it('runs create, markRead, markAllRead, and dismiss inside transactions with FOR UPDATE, audit_logs, and outbox_events', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    let txCount = 0;
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_notifications')) return [makeRow()];
        if (sql.includes('FOR UPDATE OF n')) return [makeRow()];
        if (sql.includes('SET is_read = true') && sql.includes('id = $2::uuid')) return [makeRow({ is_read: true })];
        if (sql.includes('SET is_read = true') && sql.includes('is_read = false')) return [{ id: NOTIF_ID }];
        if (sql.includes('SET deleted_at = NOW()')) return [{ id: NOTIF_ID }];
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => { txCount += 1; return cb(manager); } } as unknown as DataSource;
    const service = new AdminCommunicationNotificationCenterService(ds, new AdminCommunicationNotificationCenterRepository());

    const created = await service.createNotification(LIBRARY_ID, { branchId: BRANCH_ID, title: 'Overdue Renewal', message: '2 accounts', actionLink: '/admin/admin_finance/finance_payments' }, ACTOR);
    assert.equal(created.message, ADMIN_NOTIFICATION_CENTER_MESSAGES.CREATED);

    const read = await service.markRead(LIBRARY_ID, NOTIF_ID, BRANCH_ID, ACTOR);
    assert.equal(read.data.isRead, true);

    const allRead = await service.markAllRead(LIBRARY_ID, BRANCH_ID, ACTOR);
    assert.equal(allRead.data.updatedCount, 1);

    const dismissed = await service.dismissNotification(LIBRARY_ID, NOTIF_ID, BRANCH_ID, ACTOR);
    assert.equal(dismissed.data.deleted, true);
    assert.equal(txCount, 4);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF n')));
    for (const ev of Object.values(ADMIN_NOTIFICATION_CENTER_EVENTS)) {
      assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[4] === ev));
      assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ev));
    }

    const missingDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(missingDs.manager) } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationNotificationCenterService(missingDs, new AdminCommunicationNotificationCenterRepository()).markRead(LIBRARY_ID, NOTIF_ID, BRANCH_ID, ACTOR),
      AdminNotificationCenterNotFoundException,
    );

    const failDs = { isInitialized: true, manager: { query: async () => { throw new Error('raw sql secret'); } } } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationNotificationCenterService(failDs, new AdminCommunicationNotificationCenterRepository()).listNotifications(LIBRARY_ID),
      (e: unknown) => e instanceof AdminNotificationCenterTransactionFailedException && !e.message.includes('raw sql'),
    );
  });
});
