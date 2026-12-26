// RESPONSIBILITY: Unit specification covering 8 states, safe actionLink, LIKE escaping, FOR UPDATE, audit/outbox, and tenant safety.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Logger } from '@nestjs/common';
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
    assert.equal(isSafeActionLink('https://example.com/notice'), false);
    assert.equal(isSafeActionLink('/\\evil.com/phish'), false);
    assert.equal(isSafeActionLink('/admin/../secret'), false);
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
    assert.equal((res.meta as { unreadCount?: number })?.unreadCount, 1);
  });

  it('includes nullable branch_id library-wide alerts and emits unified admin_notifications audit/outbox envelopes', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        if (sql.includes('INSERT INTO public.admin_notifications')) return [makeRow({ branch_id: null, branch_name: 'All Branches' })];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
    const service = new AdminCommunicationNotificationCenterService(ds, new AdminCommunicationNotificationCenterRepository());

    await service.listNotifications(LIBRARY_ID, BRANCH_ID);
    assert.ok(calls.some((c) => c.sql.includes('n.branch_id IS NULL')));

    const created = await service.createNotification(LIBRARY_ID, { title: 'Network Alert', message: 'System update' }, ACTOR);
    assert.equal(created.data.branchId, null);
    const auditCall = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(auditCall?.sql.includes("'admin_notifications'"));
    assert.ok(auditCall?.sql.includes('detail'));
    const outboxCall = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    const envelope = JSON.parse(String(outboxCall?.params[4] ?? '{}')) as Record<string, unknown>;
    assert.equal(envelope.eventName, ADMIN_NOTIFICATION_CENTER_EVENTS.CREATED);
    assert.equal(envelope.actorId, ACTOR_ID);
    assert.equal(typeof envelope.occurredAt, 'string');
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

  it('runs create, markRead, markAllRead, and dismiss inside transactions with FOR UPDATE, per-user reads, audit_logs, and outbox_events', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    let txCount = 0;
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_notifications')) return [makeRow()];
        if (sql.includes('FOR UPDATE OF n')) return [makeRow({ is_read: sql.includes('is_read') && calls.some((c) => c.sql.includes('WITH target AS')) })];
        if (sql.includes('WITH target AS') && sql.includes('admin_notification_reads')) return [makeRow({ is_read: !sql.includes('false AS is_read') })];
        if (sql.includes('LEFT JOIN public.admin_notification_reads nr') && sql.includes('ON CONFLICT (notification_id, user_id) DO UPDATE')) return [{ id: NOTIF_ID }];
        if (sql.includes('dismissed_at = COALESCE') && sql.includes('admin_notification_reads')) return [{ id: NOTIF_ID }];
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

    const unread = await service.markUnread(LIBRARY_ID, NOTIF_ID, BRANCH_ID, ACTOR);
    assert.equal(unread.data.isRead, false);

    const allRead = await service.markAllRead(LIBRARY_ID, BRANCH_ID, ACTOR);
    assert.equal(allRead.data.updatedCount, 1);

    const dismissed = await service.dismissNotification(LIBRARY_ID, NOTIF_ID, BRANCH_ID, ACTOR);
    assert.equal(dismissed.data.deleted, true);
    assert.equal(txCount, 5);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF n')));
    assert.ok(!calls.some((c) => c.sql.includes('UPDATE public.admin_notifications')));
    assert.equal(calls.filter((c) => c.sql.includes('ON CONFLICT (notification_id, user_id) DO UPDATE')).length, 4);
    for (const ev of Object.values(ADMIN_NOTIFICATION_CENTER_EVENTS)) {
      assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[4] === ev));
      assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ev));
    }

    const missingDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(missingDs.manager) } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationNotificationCenterService(missingDs, new AdminCommunicationNotificationCenterRepository()).markRead(LIBRARY_ID, NOTIF_ID, BRANCH_ID, ACTOR),
      AdminNotificationCenterNotFoundException,
    );

    const logged: string[] = [];
    const origWarn = Logger.prototype.warn;
    Logger.prototype.warn = function (msg: unknown) {
      logged.push(String(msg));
    };
    try {
      const failDs = { isInitialized: true, manager: { query: async () => { throw new Error('raw sql secret'); } } } as unknown as DataSource;
      await assert.rejects(
        () => new AdminCommunicationNotificationCenterService(failDs, new AdminCommunicationNotificationCenterRepository()).listNotifications(LIBRARY_ID),
        (e: unknown) => e instanceof AdminNotificationCenterTransactionFailedException && !e.message.includes('raw sql'),
      );
      assert.equal(logged.length, 1);
      assert.equal(logged[0], 'NOTIFICATION_CENTER_DB_ERROR name=Error pgCode=none');
      assert.ok(!logged[0]?.includes('raw sql secret'));
    } finally {
      Logger.prototype.warn = origWarn;
    }
  });

  it('isolates listNotifications and unreadCount per user via admin_notification_reads LEFT JOIN (AD-U33-B01)', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '3' }];
        return [makeRow({ is_read: true })];
      },
    } as unknown as EntityManager;
    const service = new AdminCommunicationNotificationCenterService({ isInitialized: true, manager } as unknown as DataSource, new AdminCommunicationNotificationCenterRepository());

    const res = await service.listNotifications(LIBRARY_ID, BRANCH_ID, undefined, undefined, 'true', 1, 10, undefined, undefined, ACTOR_ID);
    assert.equal(res.data[0]?.isRead, true);
    assert.equal((res.meta as { unreadCount?: number })?.unreadCount, 3);
    for (const q of queries) {
      assert.ok(q.sql.includes('LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id ='));
      assert.ok(q.sql.includes('nr.dismissed_at IS NULL'));
      if (!q.sql.includes('GROUP BY n.category')) {
        assert.ok(q.sql.includes('COALESCE(nr.is_read, n.is_read)'));
      }
      assert.ok(q.params.includes(ACTOR_ID));
    }
    assert.ok(queries[0]?.sql.includes('COALESCE(nr.is_read, n.is_read) = false'));
    assert.ok(queries[2]?.sql.includes('COALESCE(nr.is_read, n.is_read) = false'));
  });
});
