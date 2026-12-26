// RESPONSIBILITY: Unit specification covering 8 states, tenant-tz activeOnly, local DATE formatting, channel allowlist, FOR UPDATE, audit/outbox, and broadcast.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  ADMIN_COMMUNICATION_NOTICES_EVENTS,
  ADMIN_COMMUNICATION_NOTICES_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import { assertRegisteredEvent, isResourceChangeEvent } from '@/core/event-registry.constants.js';
import {
  AdminCommunicationNoticesConflictException,
  AdminCommunicationNoticesForbiddenException,
  AdminCommunicationNoticesNotFoundException,
  AdminCommunicationNoticesTooManyRequestsException,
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
import { AdminCommunicationNoticesCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-controllers/admin-communication-notices-command.controller.js';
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
    assert.ok(calls[1]?.sql.includes('ORDER BY n.is_pinned DESC, n.created_at DESC, n.id DESC'));
    assert.ok(calls[1]?.sql.includes('public.admin_notice_reads'));
    assert.ok(calls[1]?.sql.includes("THEN 'ACTIVE' ELSE 'EXPIRED' END AS status"));
    assert.equal(calls[1]?.sql.includes("'Asia/Kolkata'"), false);
  });

  it('maps optional server-computed status ACTIVE/EXPIRED from list query without breaking missing status', async () => {
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        queries.push({ sql, params });
        if (sql.includes('SELECT COUNT(*)::int AS total')) return [{ total: 2 }];
        return [
          makeRow({ id: NOTICE_ID, status: 'ACTIVE' }),
          makeRow({ id: ACTOR_ID, status: 'EXPIRED' }),
        ];
      },
    } as unknown as EntityManager;
    const service = new AdminCommunicationNoticesService({ isInitialized: true, manager } as unknown as DataSource, new AdminCommunicationNoticesRepository());

    const res = await service.listNotices(LIBRARY_ID);
    assert.equal(res.data[0]?.status, 'ACTIVE');
    assert.equal(res.data[1]?.status, 'EXPIRED');
    assert.equal(queries[1]?.params?.[1], 'Asia/Kolkata');
    assert.ok(queries[1]?.sql.includes("THEN 'ACTIVE' ELSE 'EXPIRED' END AS status"));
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
        if (sql.includes('AS business_date')) return [{ business_date: '2026-12-25' }];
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

    const guardDs = {
      isInitialized: true,
      manager: {
        query: async (sql: string) => {
          if (sql.includes('AS business_date')) return [{ business_date: '2026-12-25' }];
          if (sql.includes('FOR UPDATE OF n')) return [makeRow({ superadmin_notice_id: ACTOR_ID, valid_till: '2026-12-31' })];
          return [];
        },
      },
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(guardDs.manager),
    } as unknown as DataSource;
    const guardService = new AdminCommunicationNoticesService(guardDs, new AdminCommunicationNoticesRepository());
    await assert.rejects(
      () => guardService.createNotice(LIBRARY_ID, { branchId: BRANCH_ID, superadminNoticeId: ACTOR_ID, title: 'Spoof', message: 'Body', validTill: '2026-12-31' }, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesValidationException,
    );
    await assert.rejects(
      () => guardService.createNotice(LIBRARY_ID, { branchId: BRANCH_ID, title: 'Old', message: 'Body', validTill: '2020-01-01' }, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesValidationException,
    );
    await assert.rejects(
      () => guardService.updateNotice(LIBRARY_ID, NOTICE_ID, { title: 'Tamper' }, undefined, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesForbiddenException,
    );
    await assert.rejects(
      () => guardService.deleteNotice(LIBRARY_ID, NOTICE_ID, undefined, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesForbiddenException,
    );

    const expiredDs = {
      isInitialized: true,
      manager: {
        query: async (sql: string) => {
          if (sql.includes('AS business_date')) return [{ business_date: '2026-12-25' }];
          if (sql.includes('FOR UPDATE OF n')) return [makeRow({ valid_till: '2020-01-01' })];
          return [];
        },
      },
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(expiredDs.manager),
    } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationNoticesService(expiredDs, new AdminCommunicationNoticesRepository()).broadcastNotice(LIBRARY_ID, NOTICE_ID, undefined, ACTOR),
      (e: unknown) => e instanceof AdminCommunicationNoticesConflictException,
    );
  });

  it('supports AD-U31-B03 ALL_BRANCHES network-wide notices with RBAC block and AD-U31-B15 full audit snapshots', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('AS business_date')) return [{ business_date: '2026-12-25' }];
        if (sql.includes('INSERT INTO public.admin_notices')) return [makeRow({ branch_id: null, branch_name: 'All Branches', message: 'Closed across all centers', created_by_id: ACTOR_ID, created_by_name: 'ADMIN' })];
        if (sql.includes('FOR UPDATE OF n')) return [makeRow({ branch_id: null, branch_name: 'All Branches' })];
        if (sql.includes('RETURNING id::text AS id')) return [{ id: NOTICE_ID, branch_id: null, title: 'Network Holiday', channels: ['IN_APP'], updated_at: '2026-06-01T11:00:00.000Z' }];
        if (sql.includes('INNER JOIN public.branches b')) return [{ total: 120 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    await assert.rejects(
      () => service.createNotice(LIBRARY_ID, { audienceScope: 'ALL_BRANCHES', title: 'Global', message: 'All', validTill: '2026-12-31' }, { ...ACTOR, scopedBranchId: BRANCH_ID }),
      AdminCommunicationNoticesForbiddenException,
    );

    const created = await service.createNotice(LIBRARY_ID, { audienceScope: 'ALL_BRANCHES', title: 'Network Holiday', message: 'Closed across all centers', validTill: '2026-12-31', channels: ['IN_APP'] }, ACTOR);
    assert.equal(created.data.branchId, null);
    assert.equal(created.data.audienceScope, 'ALL_BRANCHES');
    assert.equal(created.data.createdById, ACTOR_ID);

    const auditInsert = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    const newVal = JSON.parse(String(auditInsert?.params?.[8] ?? '{}')) as Record<string, unknown>;
    assert.equal(newVal.branchId, null);
    assert.equal(newVal.message, 'Closed across all centers');
    assert.equal(newVal.createdById, ACTOR_ID);

    const broadcast = await service.broadcastNotice(LIBRARY_ID, NOTICE_ID, undefined, ACTOR);
    assert.equal(broadcast.data.recipientCount, 120);
  });

  it('enforces 60s server-side broadcast cooldown (429) and serves GET /:id single-notice detail with ALL_BRANCHES visibility (AD-U31-B12, AD-U31-B21)', async () => {
    let elapsed = 12;
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('AS business_date')) return [{ business_date: '2026-12-25' }];
        if (sql.includes('FOR UPDATE OF n')) return [makeRow({ valid_till: '2026-12-31' })];
        if (sql.includes('AS elapsed_seconds')) return [{ elapsed_seconds: elapsed }];
        if (sql.includes('RETURNING id::text AS id')) return [{ id: NOTICE_ID, branch_id: BRANCH_ID, title: 'Alert', channels: ['WHATSAPP'], updated_at: '2026-12-25T10:00:00.000Z' }];
        if (sql.includes('FROM public.admin_members')) return [{ total: 5 }];
        if (sql.includes('FROM public.admin_notices n') && sql.includes('LIMIT 1')) return [makeRow({ branch_id: null, branch_name: 'All Branches', status: 'ACTIVE' })];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    await assert.rejects(
      () => service.broadcastNotice(LIBRARY_ID, NOTICE_ID, BRANCH_ID, ACTOR),
      AdminCommunicationNoticesTooManyRequestsException,
    );

    elapsed = 65;
    const ok = await service.broadcastNotice(LIBRARY_ID, NOTICE_ID, BRANCH_ID, ACTOR);
    assert.equal(ok.data.recipientCount, 5);

    const detail = await service.getNoticeById(LIBRARY_ID, NOTICE_ID, BRANCH_ID);
    assert.equal(detail.message, ADMIN_COMMUNICATION_NOTICES_MESSAGES.RETRIEVED);
    assert.equal(detail.data.audienceScope, 'ALL_BRANCHES');
    assert.ok(sqls.some((s) => s.includes('OR n.branch_id IS NULL')));

    await assert.rejects(() => service.getNoticeById(LIBRARY_ID, 'bad-uuid', BRANCH_ID), AdminCommunicationNoticesValidationException);
    const missingDs = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    await assert.rejects(() => new AdminCommunicationNoticesService(missingDs, new AdminCommunicationNoticesRepository()).getNoticeById(LIBRARY_ID, NOTICE_ID, BRANCH_ID), AdminCommunicationNoticesNotFoundException);
  });

  it('Admin notice CRUD events are registered in ADMIN_DOMAIN_EVENT_TYPES (never poisoned by resource-change handler)', () => {
    for (const evt of [
      ADMIN_COMMUNICATION_NOTICES_EVENTS.CREATED,
      ADMIN_COMMUNICATION_NOTICES_EVENTS.UPDATED,
      ADMIN_COMMUNICATION_NOTICES_EVENTS.DELETED,
    ]) {
      assert.doesNotThrow(() => assertRegisteredEvent(evt, 1));
      assert.equal(isResourceChangeEvent(evt), false);
    }
  });

  it('skips redundant branchBelongsToLibrary query on PATCH when branch is unchanged, while enforcing 403/404 on branch change (AD-U31-B25)', async () => {
    const OTHER_BRANCH_ID = '55555555-5555-4555-8555-555555555555';
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('FOR UPDATE OF n')) return [makeRow({ branch_id: BRANCH_ID })];
        if (sql.includes('SELECT 1 AS ok FROM public.branches')) return [];
        if (sql.includes('UPDATE public.admin_notices')) return [makeRow({ title: 'Title Only Fix' })];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());
    const controller = new AdminCommunicationNoticesCommandController(service);
    const branchCtx = { libraryId: LIBRARY_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['ADMIN'] };

    // Branch-scoped text-only PATCH must NOT trigger SELECT 1 AS ok FROM public.branches lookup
    const textOnly = await controller.updateNotice(LIBRARY_ID, branchCtx, NOTICE_ID, { title: 'Title Only Fix' });
    assert.equal(textOnly.data.title, 'Title Only Fix');
    assert.equal(sqls.some((s) => s.includes('SELECT 1 AS ok FROM public.branches')), false);

    // Explicit unchanged branchId also skips redundant branch ownership lookup
    await service.updateNotice(LIBRARY_ID, NOTICE_ID, { branchId: BRANCH_ID, title: 'Same Branch' }, BRANCH_ID, ACTOR);
    assert.equal(sqls.some((s) => s.includes('SELECT 1 AS ok FROM public.branches')), false);

    // Branch-scoped user attempting to move notice to another branch still fails 403
    assert.throws(
      () => controller.updateNotice(LIBRARY_ID, branchCtx, NOTICE_ID, { branchId: OTHER_BRANCH_ID, title: 'Move' }),
      (e: unknown) => typeof e === 'object' && e !== null && 'status' in e && (e as { status: number }).status === 403,
    );

    // Library-wide user moving notice to nonexistent/foreign branch still validates and returns 404
    await assert.rejects(
      () => service.updateNotice(LIBRARY_ID, NOTICE_ID, { branchId: OTHER_BRANCH_ID }, undefined, ACTOR),
      AdminCommunicationNoticesNotFoundException,
    );
    assert.equal(sqls.some((s) => s.includes('SELECT 1 AS ok FROM public.branches')), true);
  });

  it('supports pinning metadata, readCount subquery, and idempotent POST :id/read receipts (AD-U31-B25)', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    let firstInsert = true;
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('SELECT COUNT(*)::int AS total')) return [{ total: 1 }];
        if (sql.includes('INSERT INTO public.admin_notice_reads')) {
          if (firstInsert) {
            firstInsert = false;
            return [{ read_at: '2026-12-25T11:50:00.000Z' }];
          }
          return [];
        }
        if (sql.includes('FROM public.admin_notices n')) {
          return [makeRow({
            is_pinned: true,
            status: 'PUBLISHED',
            publish_at: '2026-12-25T09:00:00.000Z',
            published_at: '2026-12-25T09:05:00.000Z',
            read_count: 7,
          })];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());
    const controller = new AdminCommunicationNoticesCommandController(service);
    const ctx = { libraryId: LIBRARY_ID, actorId: ACTOR_ID, roles: ['ADMIN'] };

    const listed = await service.listNotices(LIBRARY_ID);
    assert.equal(listed.data[0]?.isPinned, true);
    assert.equal(listed.data[0]?.status, 'PUBLISHED');
    assert.equal(listed.data[0]?.publishAt, '2026-12-25T09:00:00.000Z');
    assert.equal(listed.data[0]?.publishedAt, '2026-12-25T09:05:00.000Z');
    assert.equal(listed.data[0]?.readCount, 7);
    assert.ok(calls[1]?.sql.includes('ORDER BY n.is_pinned DESC, n.created_at DESC, n.id DESC'));
    assert.ok(calls[1]?.sql.includes('FROM public.admin_notice_reads nr'));

    const firstRead = await controller.markNoticeRead(LIBRARY_ID, ctx, NOTICE_ID);
    assert.equal(firstRead.message, ADMIN_COMMUNICATION_NOTICES_MESSAGES.READ);
    assert.equal(firstRead.data.noticeId, NOTICE_ID);
    assert.equal(firstRead.data.read, true);
    assert.equal(firstRead.data.alreadyRead, false);
    assert.equal(firstRead.data.readAt, '2026-12-25T11:50:00.000Z');
    const insertCall = calls.find((c) => c.sql.includes('INSERT INTO public.admin_notice_reads'));
    assert.ok(insertCall?.sql.includes('ON CONFLICT (notice_id, user_id) DO NOTHING'));
    assert.deepEqual(insertCall?.params, [LIBRARY_ID, NOTICE_ID, ACTOR_ID]);

    const repeatRead = await controller.markNoticeRead(LIBRARY_ID, ctx, NOTICE_ID);
    assert.equal(repeatRead.data.alreadyRead, true);
    assert.equal(repeatRead.data.readAt, null);

    await assert.rejects(() => service.markNoticeRead(LIBRARY_ID, NOTICE_ID, undefined, {}), AdminCommunicationNoticesUnauthorizedException);
    const missingDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(missingDs.manager) } as unknown as DataSource;
    await assert.rejects(() => new AdminCommunicationNoticesService(missingDs, new AdminCommunicationNoticesRepository()).markNoticeRead(LIBRARY_ID, NOTICE_ID, undefined, ACTOR), AdminCommunicationNoticesNotFoundException);
  });

  it('persists lifecycle status on create/update (maxLength 24) and updates last_broadcast_at on broadcast', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('AS business_date')) return [{ business_date: '2026-12-26' }];
        if (sql.includes('INSERT INTO public.admin_notices')) return [makeRow({ status: 'DRAFT' })];
        if (sql.includes('FOR UPDATE OF n')) return [makeRow({ status: 'DRAFT', valid_till: '2099-12-31' })];
        if (sql.includes('elapsed_seconds')) return [{ elapsed_seconds: null }];
        if (sql.includes('last_broadcast_at = NOW()')) return [{ id: NOTICE_ID, branch_id: null, title: 'Holiday', channels: ['WHATSAPP'], updated_at: '2026-12-26T01:00:00.000Z' }];
        if (sql.includes('UPDATE public.admin_notices')) return [makeRow({ status: 'PUBLISHED' })];
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('COUNT(*)::int AS total')) return [{ total: 3 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    await assert.rejects(
      () => service.createNotice(LIBRARY_ID, { title: 'T', message: 'M', validTill: '2099-12-31', status: 'S'.repeat(25) }, ACTOR),
      AdminCommunicationNoticesValidationException,
    );

    const created = await service.createNotice(LIBRARY_ID, { title: 'T', message: 'M', validTill: '2099-12-31', status: 'DRAFT' }, ACTOR);
    assert.equal(created.data.status, 'DRAFT');
    const insertCall = calls.find((c) => c.sql.includes('INSERT INTO public.admin_notices'));
    assert.ok(insertCall?.sql.includes('status'));
    assert.equal(insertCall?.params?.[14], 'DRAFT');

    await service.updateNotice(LIBRARY_ID, NOTICE_ID, { status: 'PUBLISHED' }, undefined, ACTOR);
    const updateCall = calls.find((c) => c.sql.includes('status = COALESCE(NULLIF(BTRIM($16)'));
    assert.equal(updateCall?.params?.[15], 'PUBLISHED');

    await service.broadcastNotice(LIBRARY_ID, NOTICE_ID, undefined, ACTOR);
    assert.ok(calls.some((c) => c.sql.includes('last_broadcast_at = NOW()')));
  });
});
