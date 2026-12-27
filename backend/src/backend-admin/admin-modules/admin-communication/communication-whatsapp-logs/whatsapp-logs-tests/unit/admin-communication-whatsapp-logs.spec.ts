// RESPONSIBILITY: Unit specification covering 8 states, RAG PII redaction, tenant-tz dates, phone masking, FOR UPDATE, audit/outbox.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Logger } from '@nestjs/common';
import type { DataSource, EntityManager } from 'typeorm';

import {
  ADMIN_WA_LOGS_EVENTS,
  ADMIN_WA_LOGS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';
import {
  AdminWhatsappLogsConflictException,
  AdminWhatsappLogsNotFoundException,
  AdminWhatsappLogsTransactionFailedException,
  AdminWhatsappLogsUnauthorizedException,
  AdminWhatsappLogsValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.js';
import {
  escapeLikePattern,
  isValidCalendarDate,
  mapAdminWhatsappLogRow,
  maskPhoneForAudit,
  redactMessageContentPii,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs.mapper.js';
import { mapAdminCommunicationWhatsappLogsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs-rag.mapper.js';
import { AdminCommunicationWhatsappLogsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs.repository.js';
import { AdminCommunicationWhatsappLogsService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-services/admin-communication-whatsapp-logs.service.js';
import { ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-tests/fixtures/admin-communication-whatsapp-logs-8states.fixture.js';
import { createAdminCommunicationWhatsappLogsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-tests/harness/admin-communication-whatsapp-logs.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const LOG_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: LOG_ID,
    library_id: LIBRARY_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Karol Bagh Central',
    member_id: null,
    student_name: 'Amit Verma',
    template_id: null,
    recipient_phone: '+919876543210',
    status: 'FAILED',
    message_type: 'fee_reminder',
    dispatch_mode: 'auto_api_single',
    message_content: 'Please pay your due fee',
    error_message: 'Not registered',
    provider_message_id: null,
    created_at: '2026-06-01T10:00:00.000Z',
    updated_at: '2026-06-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('AdminCommunicationWhatsappLogs unit suite', () => {
  it('provides all 8 canonical fixture states, harness, and strict RAG PII/message redaction', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES.empty.total, 0);
    assert.equal(createAdminCommunicationWhatsappLogsHarness().buildMeta(50, 2, 25).totalPages, 2);

    const rag = mapAdminCommunicationWhatsappLogsListToRag([
      { ...ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES.populated.items[0], recipientPhone: '+919876543210', studentName: 'Amit', memberId: ACTOR_ID, messageContent: 'Secret OTP 1234' },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-communication-whatsapp-logs');
    for (const k of ['email', 'recipientPhone', 'studentName', 'memberId', 'messageContent']) {
      assert.equal(k in rag[0].metadata, false);
    }
    assert.equal(maskPhoneForAudit('+919876543210'), '***3210');
    assert.equal(isValidCalendarDate('2026-02-31'), false);
    assert.equal(escapeLikePattern('50%_\\x'), '50\\%\\_\\\\x');

    const rawMsg = 'Hi Amit, contact amit.verma@gmail.com or +91 98765-43210. Your OTP is 123456, code: 4829, PIN-7341. Due on 2026-06-15 10:30.';
    const scrubbed = redactMessageContentPii(rawMsg);
    assert.equal(scrubbed, 'Hi Amit, contact a***@gmail.com or ***3210. Your OTP is ****, code: ****, PIN-****. Due on 2026-06-15 10:30.');
    assert.equal(redactMessageContentPii(scrubbed), scrubbed);
    assert.equal(redactMessageContentPii(null), null);
    assert.equal(mapAdminWhatsappLogRow(makeRow({ message_content: 'Call 9876543210 or email bob@lib.in OTP 654321' })).messageContent, 'Call ***3210 or email b***@lib.in OTP ****');
  });

  it('fails closed on invalid libraryId/dates, uses tenant-tz dates, escapes wildcards, and sorts deterministically', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminCommunicationWhatsappLogsService({ isInitialized: true, manager } as unknown as DataSource, new AdminCommunicationWhatsappLogsRepository());

    await assert.rejects(() => service.listLogs(undefined), AdminWhatsappLogsValidationException);
    await assert.rejects(() => service.listLogs(LIBRARY_ID, undefined, undefined, undefined, 1, 10, undefined, undefined, '2026-02-31'), AdminWhatsappLogsValidationException);
    await assert.rejects(() => service.listLogs(LIBRARY_ID, undefined, undefined, undefined, 1, 10, undefined, undefined, '2026-12-31', '2026-01-01'), AdminWhatsappLogsValidationException);

    const res = await service.listLogs(LIBRARY_ID, undefined, 'SENT', 'fee_reminder', 2, 15, '50%_98765', 'auto_api_single', '2026-01-01', '2026-12-31');
    assert.equal(res.meta?.total, 2);
    assert.ok(queries[0]?.sql.includes('WITH tenant_tz AS'));
    assert.ok(queries[0]?.sql.includes('lib.deleted_at IS NULL'));
    assert.ok(queries[1]?.sql.includes('lib.deleted_at IS NULL'));
    assert.ok(queries[0]?.sql.includes('AT TIME ZONE tenant_tz.tz'));
    assert.equal(queries[0]?.params[1], 'Asia/Kolkata');
    assert.equal(queries[0]?.params[7], '%50\\%\\_98765%');
    assert.ok(queries[1]?.sql.includes("ESCAPE '\\'"));
    assert.ok(queries[1]?.sql.includes('ORDER BY l.created_at DESC, l.id DESC'));

    const testQueries: Array<{ sql: string; params: unknown[] }> = [];
    const testManager = {
      query: async (sql: string, params: unknown[] = []) => {
        testQueries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [makeRow({ message_type: 'TEST_TEMPLATE', dispatch_mode: 'AUTO_API_SINGLE' })];
      },
    } as unknown as EntityManager;
    const testSvc = new AdminCommunicationWhatsappLogsService({ isInitialized: true, manager: testManager } as unknown as DataSource, new AdminCommunicationWhatsappLogsRepository());
    const testRes = await testSvc.listLogs(LIBRARY_ID, undefined, undefined, 'TEST_TEMPLATE', 1, 10, undefined, 'AUTO_API_SINGLE');
    assert.equal(testRes.data[0]?.messageType, 'TEST_TEMPLATE');
    assert.ok(testQueries[0]?.sql.includes("LOWER(COALESCE(l.message_type, '')) = LOWER("));
    assert.ok(testQueries[0]?.sql.includes("LOWER(COALESCE(l.dispatch_mode, '')) = LOWER("));
    assert.equal(testQueries[0]?.sql.includes("'manual_free_web'"), false);
  });

  it('requires auth actor, masks phone in audit/outbox, locks FOR UPDATE, and handles 404/500 safely', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    let txCount = 0;
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_whatsapp_logs')) return [makeRow({ status: 'QUEUED', error_message: null })];
        if (sql.includes('FOR UPDATE OF l')) return [makeRow({ status: String(params?.[1] === LOG_ID ? nextLockStatus : 'FAILED') })];
        if (sql.includes('UPDATE public.admin_whatsapp_logs')) return [makeRow({ status: String(params?.[2] ?? 'SENT'), error_message: null })];
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    let nextLockStatus = 'FAILED';
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => { txCount += 1; return cb(manager); } } as unknown as DataSource;
    const service = new AdminCommunicationWhatsappLogsService(ds, new AdminCommunicationWhatsappLogsRepository());

    await assert.rejects(
      () => service.createLog(LIBRARY_ID, { branchId: BRANCH_ID, recipientPhone: '+919876543210' }),
      AdminWhatsappLogsUnauthorizedException,
    );

    const created = await service.createLog(LIBRARY_ID, { branchId: BRANCH_ID, recipientPhone: '+919876543210', status: 'FAILED', messageType: 'fee_reminder' }, ACTOR);
    assert.equal(created.message, ADMIN_WA_LOGS_MESSAGES.CREATED);
    assert.equal(created.data.status, 'QUEUED');
    const outboxCreate = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ADMIN_WA_LOGS_EVENTS.DISPATCHED);
    assert.ok(outboxCreate);
    assert.ok(String(outboxCreate.params?.[4]).includes('***3210'));
    assert.equal(String(outboxCreate.params?.[4]).includes('9876543210'), false);

    await assert.rejects(
      () => service.updateStatus(LIBRARY_ID, LOG_ID, { status: 'SENT' }, BRANCH_ID, ACTOR),
      AdminWhatsappLogsConflictException,
    );

    nextLockStatus = 'QUEUED';
    const updated = await service.updateStatus(LIBRARY_ID, LOG_ID, { status: 'SENT' }, BRANCH_ID, ACTOR);
    assert.equal(updated.data.status, 'SENT');
    assert.equal(updated.data.errorMessage, null);

    nextLockStatus = 'DELIVERED';
    const readUpdated = await service.updateStatus(LIBRARY_ID, LOG_ID, { status: 'READ' }, BRANCH_ID, ACTOR);
    assert.equal(readUpdated.data.status, 'READ');

    nextLockStatus = 'READ';
    await assert.rejects(
      () => service.updateStatus(LIBRARY_ID, LOG_ID, { status: 'SENT' }, BRANCH_ID, ACTOR),
      AdminWhatsappLogsConflictException,
    );

    nextLockStatus = 'QUEUED';
    await assert.rejects(
      () => service.updateStatus(LIBRARY_ID, LOG_ID, { status: 'READ' }, BRANCH_ID, ACTOR),
      AdminWhatsappLogsConflictException,
    );

    assert.equal(txCount, 6);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF l')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[4] === ADMIN_WA_LOGS_EVENTS.STATUS_UPDATED));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ADMIN_WA_LOGS_EVENTS.STATUS_UPDATED));

    const missingDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(missingDs.manager) } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationWhatsappLogsService(missingDs, new AdminCommunicationWhatsappLogsRepository()).updateStatus(LIBRARY_ID, LOG_ID, { status: 'SENT' }, BRANCH_ID, ACTOR),
      AdminWhatsappLogsNotFoundException,
    );

    const logged: string[] = [];
    const origWarn = Logger.prototype.warn;
    Logger.prototype.warn = function (msg: unknown) {
      logged.push(String(msg));
    };
    try {
      const failDs = { isInitialized: true, manager: { query: async () => { throw new Error('raw sql secret'); } } } as unknown as DataSource;
      await assert.rejects(
        () => new AdminCommunicationWhatsappLogsService(failDs, new AdminCommunicationWhatsappLogsRepository()).listLogs(LIBRARY_ID),
        (e: unknown) => e instanceof AdminWhatsappLogsTransactionFailedException && !e.message.includes('raw sql'),
      );
      assert.equal(logged.length, 1);
      assert.equal(logged[0], 'WA_LOGS_DB_ERROR name=Error pgCode=none');
      assert.ok(!logged[0]?.includes('raw sql secret'));
    } finally {
      Logger.prototype.warn = origWarn;
    }

    const badRefDs = {
      isInitialized: true,
      manager: {
        query: async (sql: string) => (sql.includes('FROM public.branches') ? [{ ok: 1 }] : []),
      },
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(badRefDs.manager),
    } as unknown as DataSource;
    const badRefSvc = new AdminCommunicationWhatsappLogsService(badRefDs, new AdminCommunicationWhatsappLogsRepository());
    await assert.rejects(
      () => badRefSvc.createLog(LIBRARY_ID, { branchId: BRANCH_ID, memberId: ACTOR_ID, recipientPhone: '+919876543210' }, ACTOR),
      AdminWhatsappLogsNotFoundException,
    );
    await assert.rejects(
      () => badRefSvc.createLog(LIBRARY_ID, { branchId: BRANCH_ID, templateId: LOG_ID, recipientPhone: '+919876543210' }, ACTOR),
      AdminWhatsappLogsNotFoundException,
    );
  });

  it('computes branch-scoped unfiltered KPI summary counts safely', async () => {
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        queries.push({ sql, params });
        return [{ total: 10, delivered: 5, in_transit: 3, failed: 2 }];
      },
    } as unknown as EntityManager;
    const svc = new AdminCommunicationWhatsappLogsService(
      { isInitialized: true, manager } as unknown as DataSource,
      new AdminCommunicationWhatsappLogsRepository(),
    );

    await assert.rejects(() => svc.getSummary(undefined), AdminWhatsappLogsValidationException);
    const res = await svc.getSummary(LIBRARY_ID, BRANCH_ID);
    assert.deepEqual(res.data, { total: 10, delivered: 5, inTransit: 3, failed: 2 });
    assert.equal(queries.length, 1);
    assert.ok(queries[0]?.sql.includes('l.library_id = $1::uuid'));
    assert.ok(queries[0]?.sql.includes('l.branch_id = $2::uuid'));
    assert.ok(queries[0]?.sql.includes("l.status::text IN ('DELIVERED', 'READ')"));
    assert.ok(queries[0]?.sql.includes("l.status::text IN ('QUEUED', 'SENT')"));
    assert.ok(queries[0]?.sql.includes("l.status::text = 'FAILED'"));
  });
});
