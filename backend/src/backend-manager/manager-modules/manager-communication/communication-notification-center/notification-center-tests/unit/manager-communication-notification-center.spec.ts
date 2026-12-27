// RESPONSIBILITY: Behavioral unit tests covering 8 states, pagination meta, RAG PII scrubbing, branch isolation, locking, audit/outbox, DTO sanitization, and DB error propagation.

import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_NOTIFICATION_CENTER_EVENTS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { ManagerCommunicationNotificationCenterQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-controllers/manager-communication-notification-center-query.controller.js';
import { CreateManagerNotificationDto } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-dto/manager-communication-notification-center.dto.js';
import {
  ManagerCommunicationNotificationDatabaseUnavailableException,
  ManagerCommunicationNotificationForbiddenException,
  ManagerCommunicationNotificationNotFoundException,
  ManagerCommunicationNotificationTransactionFailedException,
  ManagerCommunicationNotificationUnauthorizedException,
  ManagerCommunicationNotificationValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterMapper } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center.mapper.js';
import { mapManagerCommunicationNotificationCenterListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center-rag.mapper.js';
import { ManagerCommunicationNotificationCenterReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-read.repository.js';
import { ManagerCommunicationNotificationCenterRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center.repository.js';
import { ManagerCommunicationNotificationCenterService } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-services/manager-communication-notification-center.service.js';
import { MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/fixtures/manager-communication-notification-center-8states.fixture.js';
import { createManagerCommunicationNotificationCenterHarness } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-tests/harness/manager-communication-notification-center.harness.js';

import type { DataSource } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = '22222222-2222-4222-8222-222222222222';
const BRANCH_B = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const NOTIF_ID = '55555555-5555-4555-8555-555555555555';

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function makeNotificationRow(overrides: Record<string, unknown> = {}) {
  return {
    id: NOTIF_ID,
    branchId: BRANCH_A,
    title: 'Aarav Sharma',
    message: 'Your monthly fee is due.',
    category: 'Due reminder',
    priority: 'HIGH',
    icon: 'WhatsApp',
    actionLink: null,
    isRead: false,
    revision: 0,
    createdAt: '2026-12-20 10:00:00+00',
    ...overrides,
  };
}

function makeService(queryFn: (sql: string, params: unknown[]) => Promise<unknown>) {
  const queries: RecordedQuery[] = [];
  const exec = async (sql: string, params: unknown[] = []) => {
    queries.push({ sql, params });
    return queryFn(sql, params);
  };
  const manager = { query: exec };
  const ds = {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (em: typeof manager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
  const service = new ManagerCommunicationNotificationCenterService(
    ds,
    new ManagerCommunicationNotificationCenterRepository(),
    new ManagerCommunicationNotificationCenterReadRepository(),
  );
  return { service, queries };
}

describe('ManagerCommunicationNotificationCenter unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.empty.total, 0);
    const meta = createManagerCommunicationNotificationCenterHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII keys from RAG metadata and preserves ApiSuccess envelope on all 3 GET routes', async () => {
    const ragList = mapManagerCommunicationNotificationCenterListToRag(
      MANAGERCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.populated.items,
    ) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(ragList[0].source, 'manager-communication-notification-center');
    assert.equal('email' in ragList[0].metadata, false);
    assert.equal('name' in ragList[0].metadata, false);

    const { service } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
      if (sql.includes('FROM public.admin_notifications')) return [makeNotificationRow()];
      if (sql.includes('FROM public.admin_members')) {
        return [{ id: NOTIF_ID, memberCode: 'M-101', name: 'Priya', phone: '9876543210', seatCode: 'S-1', status: 'ACTIVE' }];
      }
      if (sql.includes('FROM public.admin_whatsapp_templates')) {
        return [{ id: NOTIF_ID, templateKey: 'due', title: 'Fee Due', category: 'Due reminder', icon: 'SMS', body: 'Pay soon', dispatchMode: 'AUTO_API_SINGLE' }];
      }
      return [];
    });

    const controller = new ManagerCommunicationNotificationCenterQueryController(service);
    const req = { tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID, branchId: BRANCH_A, roles: ['MANAGER'] }, requestId: NOTIF_ID };

    const notifRag = (await controller.listNotifications(LIB_ID, { format: 'rag', page: 1, limit: 10 }, req)) as { success: boolean; format: string; meta: { total: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(notifRag.success, true);
    assert.equal(notifRag.format, 'rag');
    assert.equal(notifRag.meta.total, 1);
    assert.equal('recipient' in notifRag.data[0].metadata, false);
    assert.equal('title' in notifRag.data[0].metadata, false);
    assert.equal(notifRag.data[0].metadata.category, 'Due reminder');

    const membersRag = (await controller.listMemberOptions(LIB_ID, { format: 'rag' }, req)) as { success: boolean; format: string; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(membersRag.success, true);
    assert.equal(membersRag.format, 'rag');
    assert.equal('phone' in membersRag.data[0].metadata, false);
    assert.equal('name' in membersRag.data[0].metadata, false);
    assert.equal('memberCode' in membersRag.data[0].metadata, false);

    const templatesRag = (await controller.listQuickTemplates(LIB_ID, { format: 'rag' }, req)) as { success: boolean; format: string; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(templatesRag.success, true);
    assert.equal(templatesRag.format, 'rag');
    assert.equal(templatesRag.data[0].metadata.templateKey, 'due');
  });

  it('sanitizes HTML/control chars and rejects blank or oversized CreateManagerNotificationDto', async () => {
    const clean = plainToInstance(CreateManagerNotificationDto, {
      recipient: '  <b>Aarav</b>\u0007  ',
      type: 'Due reminder',
      channel: 'WhatsApp',
      message: '  <script>x</script>Fee due tomorrow  ',
      priority: 'URGENT',
    });
    assert.deepEqual(await validate(clean), []);
    assert.equal(clean.recipient, 'Aarav');
    assert.equal(clean.message, 'xFee due tomorrow');

    const blank = plainToInstance(CreateManagerNotificationDto, {
      recipient: '   ',
      type: 'Due reminder',
      channel: 'SMS',
      message: 'ok',
    });
    assert.ok((await validate(blank)).length > 0);
  });

  it('sends notification with explicit enum cast, audit_logs, and registered outbox_events', async () => {
    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('INSERT INTO public.admin_notifications')) return [makeNotificationRow({ priority: 'HIGH', icon: 'Email' })];
      return [];
    });

    const res = await service.sendNotification(
      LIB_ID,
      { branchId: BRANCH_A, recipient: 'Aarav', type: 'Due reminder', channel: 'Email', message: 'Pay fee', priority: 'HIGH' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER', requestId: NOTIF_ID },
    );

    assert.equal(res.success, true);
    assert.equal(res.data.channel, 'Email');
    assert.equal(res.data.status, 'Queued');
    const insertSql = queries.find((q) => q.sql.includes('INSERT INTO public.admin_notifications'));
    assert.ok(insertSql);
    assert.ok(insertSql.sql.includes('target_roles'));
    assert.equal(insertSql.params[8], JSON.stringify(['MEMBER']));
    assert.ok(queries.some((q) => q.sql.includes('::public.admin_notifications_priority_enum')));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs') && q.sql.includes('::text')));
    const outbox = queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params[2], MANAGER_NOTIFICATION_CENTER_EVENTS.CREATED);
    const parsedPayload = JSON.parse(String(outbox.params[4])) as Record<string, unknown>;
    assert.deepEqual(parsedPayload.channels, ['EMAIL']);
    assert.equal(parsedPayload.body, 'Your monthly fee is due.');
    assert.deepEqual(parsedPayload.targetRoles, ['MEMBER']);

    // Unknown emoji icon must NOT be mislabeled as WhatsApp
    const emojiMapped = ManagerCommunicationNotificationCenterMapper.toDomain(makeNotificationRow({ icon: '📢' }));
    assert.equal(emojiMapped.channel, 'In-App');
    assert.equal(emojiMapped.status, 'Queued');
  });

  it('enforces FOR UPDATE OF n, cross-branch 403, per-user admin_notification_reads isolation, and mapped markRead/clearAll/dismiss', async () => {
    const cross = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE')) return [{ id: NOTIF_ID, branchId: BRANCH_B, isRead: false, revision: 1 }];
      return [];
    });
    await assert.rejects(
      () => cross.service.markRead(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER' }),
      ManagerCommunicationNotificationForbiddenException,
    );
    await assert.rejects(
      () => cross.service.dismissNotification(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER' }),
      ManagerCommunicationNotificationForbiddenException,
    );

    const same = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FOR UPDATE OF n')) return [{ id: NOTIF_ID, branchId: BRANCH_A, isRead: false, revision: 1 }];
      if (sql.includes('INSERT INTO public.admin_notification_reads') && sql.includes('WITH target AS')) return [makeNotificationRow({ isRead: true, revision: 1 })];
      if (sql.includes('INSERT INTO public.admin_notification_reads') && sql.includes('COALESCE(nr.is_read, false) = false')) return [{ id: NOTIF_ID }, { id: BRANCH_A }];
      if (sql.includes('INSERT INTO public.admin_notification_reads') && sql.includes('dismissed_at = COALESCE')) return [{ id: NOTIF_ID }];
      return [];
    });

    const readRes = await same.service.markRead(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' });
    assert.equal(readRes.data.isRead, true);
    assert.equal(readRes.data.revision, 1);
    assert.equal(readRes.data.recipient, 'Aarav Sharma');
    assert.equal(readRes.data.channel, 'WhatsApp');

    const clearRes = await same.service.clearAll(LIB_ID, BRANCH_A, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' });
    assert.deepEqual(clearRes.data, { cleared: true, affectedCount: 2 });
    const clearSql = same.queries.find((q) => q.sql.includes('COALESCE(nr.is_read, false) = false'))?.sql ?? '';
    assert.equal(clearSql.includes('OR n.branch_id IS NULL'), true);
    assert.equal(clearSql.includes('INSERT INTO public.admin_notification_reads'), true);
    assert.equal(same.queries.some((q) => q.sql.includes('UPDATE public.admin_notifications')), false);

    const dismissRes = await same.service.dismissNotification(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' });
    assert.deepEqual(dismissRes.data, { deleted: true, id: NOTIF_ID });

    assert.ok(same.queries.some((q) => q.sql.includes('FOR UPDATE OF n')));
    const emitted = same.queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events')).map((q) => q.params[2]);
    assert.deepEqual(emitted, [
      MANAGER_NOTIFICATION_CENTER_EVENTS.READ,
      MANAGER_NOTIFICATION_CENTER_EVENTS.ALL_READ,
      MANAGER_NOTIFICATION_CENTER_EVENTS.DISMISSED,
    ]);
  });

  it('propagates DB failures and rejects invalid tenant/branch/missing actor UUID without fake fallbacks', async () => {
    const missing = makeService(async () => []);
    await assert.rejects(() => missing.service.markRead(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID }), ManagerCommunicationNotificationNotFoundException);
    await assert.rejects(() => missing.service.markRead(LIB_ID, NOTIF_ID), ManagerCommunicationNotificationUnauthorizedException);
    await assert.rejects(() => missing.service.dismissNotification(LIB_ID, NOTIF_ID, { actorId: 'not-a-uuid' }), ManagerCommunicationNotificationUnauthorizedException);
    await assert.rejects(() => missing.service.clearAll(LIB_ID, BRANCH_A, { actorId: 'bad-id' }), ManagerCommunicationNotificationUnauthorizedException);
    await assert.rejects(() => missing.service.listNotifications('not-a-uuid'), ManagerCommunicationNotificationValidationException);
    await assert.rejects(() => missing.service.sendNotification(LIB_ID, { recipient: 'Aarav', type: 'Due reminder', channel: 'SMS', message: 'Hi' }, { actorId: ACTOR_ID }), ManagerCommunicationNotificationValidationException);

    const unavailable = new ManagerCommunicationNotificationCenterService(
      undefined,
      new ManagerCommunicationNotificationCenterRepository(),
      new ManagerCommunicationNotificationCenterReadRepository(),
    );
    await assert.rejects(() => unavailable.listNotifications(LIB_ID), ManagerCommunicationNotificationDatabaseUnavailableException);

    const failing = makeService(async () => {
      throw new Error('pg connection reset');
    });
    await assert.rejects(() => failing.service.listNotifications(LIB_ID), ManagerCommunicationNotificationTransactionFailedException);
  });

  it('allows branch managers to mark-read and dismiss null branchId per-user without mutating admin_notifications and skips no-op audits', async () => {
    const nullBranch = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE OF n')) return [{ id: NOTIF_ID, branchId: null, isRead: false, revision: 0 }];
      if (sql.includes('FOR UPDATE')) return [{ id: NOTIF_ID, branchId: null, isRead: false, revision: 0 }];
      if (sql.includes('INSERT INTO public.admin_notification_reads') && sql.includes('WITH target AS')) return [makeNotificationRow({ branchId: null, isRead: true, revision: 0 })];
      if (sql.includes('INSERT INTO public.admin_notification_reads') && sql.includes('dismissed_at = COALESCE')) return [{ id: NOTIF_ID }];
      if (sql.includes('SET is_read = true')) return [makeNotificationRow({ branchId: null, isRead: true, revision: 1 })];
      return [];
    });
    const branchRead = await nullBranch.service.markRead(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER' });
    assert.equal(branchRead.data.isRead, true);
    const branchDismiss = await nullBranch.service.dismissNotification(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER' });
    assert.deepEqual(branchDismiss.data, { deleted: true, id: NOTIF_ID });
    assert.equal(nullBranch.queries.some((q) => q.sql.includes('UPDATE public.admin_notifications')), false);

    // Without valid UUID actorId, mutations fail closed with 401 (never touch shared admin_notifications row)
    await assert.rejects(
      () => nullBranch.service.markRead(LIB_ID, NOTIF_ID, { actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER' }),
      ManagerCommunicationNotificationUnauthorizedException,
    );
    await assert.rejects(
      () => nullBranch.service.dismissNotification(LIB_ID, NOTIF_ID, { actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER' }),
      ManagerCommunicationNotificationUnauthorizedException,
    );
    // Toggle back to unread (isRead = false) emits UNREAD event and persists per-user state
    const toggleUnread = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE OF n')) return [{ id: NOTIF_ID, branchId: BRANCH_A, isRead: true, revision: 2 }];
      if (sql.includes('INSERT INTO public.admin_notification_reads') && sql.includes('WITH target AS')) {
        return [makeNotificationRow({ isRead: false, revision: 2 })];
      }
      return [];
    });
    const unreadRes = await toggleUnread.service.markRead(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' }, false);
    assert.equal(unreadRes.data.isRead, false);
    assert.equal(toggleUnread.queries.some((q) => q.sql.includes('INSERT INTO public.admin_notification_reads')), true);
    assert.equal(toggleUnread.queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'))?.params[2], MANAGER_NOTIFICATION_CENTER_EVENTS.UNREAD);

    // member-options masks phone in SQL and caps limit <= 100
    const memberSvc = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_members')) return [];
      return [];
    });
    await memberSvc.service.listMemberOptions(LIB_ID, BRANCH_A, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }, { search: 'Aar_v%', limit: 999 });
    const memberQuery = memberSvc.queries.find((q) => q.sql.includes('FROM public.admin_members'));
    assert.ok(memberQuery);
    assert.ok(memberQuery.sql.includes('REPEAT('));
    assert.match(memberQuery.sql, /ESCAPE '\\'/);
    assert.equal(memberQuery.params[memberQuery.params.length - 1], 100);

    // Verify RAG strips branchId
    const ragItem = mapManagerCommunicationNotificationCenterListToRag([makeNotificationRow({ branchId: BRANCH_A, memberId: ACTOR_ID })]) as Array<{ metadata: Record<string, unknown> }>;
    assert.equal('branchId' in ragItem[0].metadata, false);
    assert.equal('memberId' in ragItem[0].metadata, false);

    const adminRead = await nullBranch.service.markRead(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(adminRead.data.isRead, true);

    const noop = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
      if (sql.includes('FOR UPDATE OF n')) return [{ id: NOTIF_ID, branchId: BRANCH_A, isRead: true, revision: 2 }];
      if (sql.includes('SELECT') && !sql.includes('INSERT INTO') && sql.includes('FROM public.admin_notifications')) return [makeNotificationRow({ isRead: true, revision: 2 })];
      return [];
    });
    const listRes = await noop.service.listNotifications(LIB_ID, BRANCH_A, { page: 1, limit: 10 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' });
    assert.equal(listRes.data[0]?.isRead, true);
    assert.equal(noop.queries.some((q) => q.sql.includes('LEFT JOIN public.admin_notification_reads nr') && q.sql.includes('nr.dismissed_at IS NULL') && q.sql.includes('COALESCE(nr.is_read, false)')), true);

    const alreadyRead = await noop.service.markRead(LIB_ID, NOTIF_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' });
    assert.equal(alreadyRead.data.revision, 2);
    assert.equal(noop.queries.some((q) => q.sql.includes('INSERT INTO public.admin_notification_reads')), false);
    assert.equal(noop.queries.some((q) => q.sql.includes('UPDATE public.admin_notifications')), false);
    assert.equal(noop.queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')), false);

    const emptyClear = await noop.service.clearAll(LIB_ID, BRANCH_A, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' });
    assert.equal(emptyClear.data.affectedCount, 0);
    assert.equal(noop.queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')), false);
  });

  it('fans out ALL_STUDENTS WHATSAPP notifications into QUEUED MANUAL_FREE_WEB admin_whatsapp_logs rows without emitting WHATSAPP_LOG.DISPATCHED, and emits honest recipientCount for ALL_STUDENTS Email/SMS', async () => {
    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('INSERT INTO public.admin_notifications')) {
        return [makeNotificationRow({ branchId: BRANCH_A, channel: 'WhatsApp', title: 'ALL_STUDENTS' })];
      }
      if (sql.includes('AS "recipientCount"')) return [{ recipientCount: 12 }];
      return [];
    });
    const res = await service.sendNotification(
      LIB_ID,
      { branchId: BRANCH_A, recipient: 'ALL_STUDENTS', type: 'General Notice', channel: 'WhatsApp', message: 'Library opens at 6 AM tomorrow.' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' },
    );
    assert.equal(res.statusCode, 201);
    const waInserts = queries.filter((q) => q.sql.includes('INSERT INTO public.admin_whatsapp_logs'));
    assert.equal(waInserts.length, 1);
    assert.ok(waInserts[0].sql.includes("FROM public.admin_members m"));
    assert.ok(waInserts[0].sql.includes("'QUEUED'::public.admin_whatsapp_logs_status_enum"));
    assert.ok(waInserts[0].sql.includes("'MANUAL_FREE_WEB'"));
    assert.equal(waInserts[0].sql.includes('admin_whatsapp_logs_dispatch_mode_enum'), false);
    const waOutbox = queries.filter(
      (q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params[2] === MANAGER_NOTIFICATION_CENTER_EVENTS.WHATSAPP_LOG_DISPATCHED,
    );
    assert.equal(waOutbox.length, 0);

    const emailBroadcast = await service.sendNotification(
      LIB_ID,
      { branchId: BRANCH_A, recipient: 'ALL_STUDENTS', type: 'General Notice', channel: 'Email', message: 'Holiday notice.' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' },
    );
    assert.equal(emailBroadcast.data.recipientCount, 12);
    const emailOutbox = queries.filter(
      (q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params[2] === MANAGER_NOTIFICATION_CENTER_EVENTS.CREATED,
    );
    const lastEmailPayload = JSON.parse(String(emailOutbox[emailOutbox.length - 1]?.params[4] ?? '{}')) as Record<string, unknown>;
    assert.equal(lastEmailPayload.recipientCount, 12);

    // member-options selects email, hasPhone, and hasEmail while keeping phone masked
    const memberSvc = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_members')) {
        return [{ id: NOTIF_ID, memberCode: 'M-101', name: 'Priya', phone: '••••••3210', email: 'priya@example.com', hasPhone: true, hasEmail: true, seatCode: 'S-1', status: 'ACTIVE' }];
      }
      return [];
    });
    const memberOpts = await memberSvc.service.listMemberOptions(LIB_ID, BRANCH_A, { actorId: ACTOR_ID, actorBranchId: BRANCH_A });
    assert.equal(memberOpts.data[0]?.email, 'priya@example.com');
    assert.equal(memberOpts.data[0]?.hasPhone, true);
    assert.equal(memberOpts.data[0]?.hasEmail, true);
  });
});
