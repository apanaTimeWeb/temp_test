// RESPONSIBILITY: Unit specification covering 8 states, RAG PII redaction, tenant-tz dates, phone masking, FOR UPDATE, audit/outbox.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  ADMIN_WA_LOGS_EVENTS,
  ADMIN_WA_LOGS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';
import {
  AdminWhatsappLogsNotFoundException,
  AdminWhatsappLogsTransactionFailedException,
  AdminWhatsappLogsUnauthorizedException,
  AdminWhatsappLogsValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.js';
import {
  escapeLikePattern,
  isValidCalendarDate,
  maskPhoneForAudit,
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
  });

  it('requires auth actor, masks phone in audit/outbox, locks FOR UPDATE, and handles 404/500 safely', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    let txCount = 0;
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_whatsapp_logs')) return [makeRow()];
        if (sql.includes('FOR UPDATE OF l')) return [makeRow()];
        if (sql.includes('UPDATE public.admin_whatsapp_logs')) return [makeRow({ status: 'SENT', error_message: null })];
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => { txCount += 1; return cb(manager); } } as unknown as DataSource;
    const service = new AdminCommunicationWhatsappLogsService(ds, new AdminCommunicationWhatsappLogsRepository());

    await assert.rejects(
      () => service.createLog(LIBRARY_ID, { branchId: BRANCH_ID, recipientPhone: '+919876543210' }),
      AdminWhatsappLogsUnauthorizedException,
    );

    const created = await service.createLog(LIBRARY_ID, { branchId: BRANCH_ID, recipientPhone: '+919876543210', status: 'FAILED', messageType: 'fee_reminder' }, ACTOR);
    assert.equal(created.message, ADMIN_WA_LOGS_MESSAGES.CREATED);
    const outboxCreate = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ADMIN_WA_LOGS_EVENTS.DISPATCHED);
    assert.ok(outboxCreate);
    assert.ok(String(outboxCreate.params?.[4]).includes('***3210'));
    assert.equal(String(outboxCreate.params?.[4]).includes('9876543210'), false);

    const retried = await service.updateStatus(LIBRARY_ID, LOG_ID, { status: 'SENT' }, BRANCH_ID, ACTOR);
    assert.equal(retried.data.status, 'SENT');
    assert.equal(retried.data.errorMessage, null);
    assert.equal(txCount, 2);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF l')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[4] === ADMIN_WA_LOGS_EVENTS.STATUS_UPDATED));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ADMIN_WA_LOGS_EVENTS.STATUS_UPDATED));

    const missingDs = { isInitialized: true, manager: { query: async () => [] }, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(missingDs.manager) } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationWhatsappLogsService(missingDs, new AdminCommunicationWhatsappLogsRepository()).updateStatus(LIBRARY_ID, LOG_ID, { status: 'SENT' }, BRANCH_ID, ACTOR),
      AdminWhatsappLogsNotFoundException,
    );

    const failDs = { isInitialized: true, manager: { query: async () => { throw new Error('raw sql secret'); } } } as unknown as DataSource;
    await assert.rejects(
      () => new AdminCommunicationWhatsappLogsService(failDs, new AdminCommunicationWhatsappLogsRepository()).listLogs(LIBRARY_ID),
      (e: unknown) => e instanceof AdminWhatsappLogsTransactionFailedException && !e.message.includes('raw sql'),
    );
  });
});
