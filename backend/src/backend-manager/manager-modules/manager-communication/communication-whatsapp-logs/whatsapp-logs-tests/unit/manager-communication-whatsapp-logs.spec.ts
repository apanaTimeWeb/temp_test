// RESPONSIBILITY: Behavioral unit tests covering 8 states, pagination meta, RAG PII scrubbing, status alias normalization, CSV formula neutralization, branch isolation, FOR UPDATE, audit/outbox, and DB error propagation.

import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ADMIN_DOMAIN_EVENT_TYPES, assertRegisteredEvent } from '@/core/event-registry.constants.js';
import { isWhatsappProviderConfigured } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-write.helper.js';
import { MANAGER_WHATSAPP_LOGS_EVENTS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { ManagerCommunicationWhatsappLogsQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-controllers/manager-communication-whatsapp-logs-query.controller.js';
import { ManagerWhatsappLogsQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';
import {
  ManagerCommunicationWhatsappLogsConflictException,
  ManagerCommunicationWhatsappLogsDatabaseUnavailableException,
  ManagerCommunicationWhatsappLogsForbiddenException,
  ManagerCommunicationWhatsappLogsNotFoundException,
  ManagerCommunicationWhatsappLogsTransactionFailedException,
  ManagerCommunicationWhatsappLogsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';
import { redactSensitiveMessagePreview } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs.mapper.js';
import { mapManagerCommunicationWhatsappLogsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs-rag.mapper.js';
import { ManagerCommunicationWhatsappLogsReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-read.repository.js';
import { ManagerCommunicationWhatsappLogsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.js';
import { ManagerCommunicationWhatsappLogsService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-services/manager-communication-whatsapp-logs.service.js';
import { MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/fixtures/manager-communication-whatsapp-logs-8states.fixture.js';
import { createManagerCommunicationWhatsappLogsHarness } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-tests/harness/manager-communication-whatsapp-logs.harness.js';

import type { DataSource } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = '22222222-2222-4222-8222-222222222222';
const BRANCH_B = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const LOG_ID = '55555555-5555-4555-8555-555555555555';

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function makeLogRow(overrides: Record<string, unknown> = {}) {
  return {
    id: LOG_ID,
    branchId: BRANCH_A,
    memberId: ACTOR_ID,
    studentName: 'Aarav Sharma',
    templateId: null,
    recipientPhone: '9876543210',
    status: 'FAILED',
    messageType: 'fee_reminder',
    dispatchMode: 'AUTO_API_SINGLE',
    messageContent: 'Your monthly fee is due.',
    errorMessage: 'Provider timeout',
    providerMessageId: null,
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
  const service = new ManagerCommunicationWhatsappLogsService(
    ds,
    new ManagerCommunicationWhatsappLogsRepository(),
    new ManagerCommunicationWhatsappLogsReadRepository(),
  );
  return { service, queries };
}

describe('ManagerCommunicationWhatsappLogs unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES.empty.total, 0);
    const meta = createManagerCommunicationWhatsappLogsHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII keys from RAG metadata and preserves ApiSuccess envelope on GET /?format=rag', async () => {
    const rag = mapManagerCommunicationWhatsappLogsListToRag(
      MANAGERCOMMUNICATIONWHATSAPPLOGS_8_STATES.populated.items,
    ) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-communication-whatsapp-logs');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('name' in rag[0].metadata, false);

    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
      if (sql.includes('FROM public.admin_whatsapp_logs')) return [makeLogRow()];
      return [];
    });
    const controller = new ManagerCommunicationWhatsappLogsQueryController(service);
    const req = { tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID, branchId: BRANCH_A, roles: ['MANAGER'] }, requestId: LOG_ID };

    const res = (await controller.listLogs(LIB_ID, { status: 'PENDING', format: 'rag', page: 1, limit: 25 }, req)) as {
      success: boolean;
      format: string;
      meta: { total: number };
      data: Array<{ metadata: Record<string, unknown> }>;
    };
    assert.equal(res.success, true);
    assert.equal(res.format, 'rag');
    assert.equal(res.meta.total, 1);
    assert.equal('recipientPhone' in res.data[0].metadata, false);
    assert.equal('studentName' in res.data[0].metadata, false);
    assert.equal('messageContent' in res.data[0].metadata, false);
    assert.equal('branchId' in res.data[0].metadata, false);
    assert.equal('memberId' in res.data[0].metadata, false);
    assert.equal(res.data[0].metadata.status, 'FAILED');
    assert.ok(queries.some((q) => q.sql.includes('m.branch_id = w.branch_id')));
    assert.ok(queries.some((q) => q.sql.includes('REPEAT(')));
    assert.ok(queries.some((q) => q.sql.includes('::public.admin_whatsapp_logs_status_enum') && q.params.includes('QUEUED')));
    assert.equal(redactSensitiveMessagePreview('Your OTP is 123456'), 'Your OTP is 123456');
    assert.equal(redactSensitiveMessagePreview('OTP: 123456'), 'OTP: [REDACTED]');
    assert.equal(redactSensitiveMessagePreview('https://x.test?token=secret123&ok=1'), 'https://x.test?token=[REDACTED]&ok=1');

    await controller.listLogs(LIB_ID, { search: '50%_off', page: 1, limit: 10 }, req);
    const searchQuery = queries.find((q) => q.sql.includes("ESCAPE '\\'"));
    assert.ok(searchQuery);
    assert.equal(searchQuery.params.includes('%50\\%\\_off%'), true);
  });

  it('normalizes status aliases, sanitizes search, and rejects invalid status in DTO', async () => {
    const dto = plainToInstance(ManagerWhatsappLogsQueryDto, {
      status: 'pending',
      search: '  <b>Aarav</b>\u0007  ',
    });
    assert.deepEqual(await validate(dto), []);
    assert.equal(dto.status, 'QUEUED');
    assert.equal(dto.search, 'Aarav');

    const bad = plainToInstance(ManagerWhatsappLogsQueryDto, { status: 'GHOST_STATUS' });
    assert.ok((await validate(bad)).length > 0);

    const unknownModeDto = plainToInstance(ManagerWhatsappLogsQueryDto, { dispatchMode: 'unknown' });
    assert.deepEqual(await validate(unknownModeDto), []);
    assert.equal(unknownModeDto.dispatchMode, 'UNKNOWN');

    const badModeDto = plainToInstance(ManagerWhatsappLogsQueryDto, { dispatchMode: 'INVALID_MODE' });
    assert.ok((await validate(badModeDto)).length > 0);

    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 0 }];
      return [];
    });
    await service.listLogs(LIB_ID, { branchId: BRANCH_A, dispatchMode: 'UNKNOWN', page: 1, limit: 25 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A });
    assert.ok(queries.some((q) => q.sql.includes("NOT LIKE '%API%'") && q.sql.includes("NOT LIKE '%WEB%'") && q.sql.includes("NOT LIKE '%MANUAL%'")));
  });

  it('exports formula-safe bounded multi-page CSV using tenant business date', async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => makeLogRow({ id: `${LOG_ID.slice(0, 24)}${String(i).padStart(12, '0')}`, studentName: i === 0 ? '=CMD|calc' : `Student ${i}` }));
    const page2 = [makeLogRow({ id: '66666666-6666-4666-8666-666666666666', studentName: '+HYPERLINK("evil")' }), makeLogRow({ id: '77777777-7777-4777-8777-777777777777', studentName: '  =SUM(A1:A2)' })];

    const { service } = makeService(async (sql, params) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 102 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.admin_whatsapp_logs')) return params[params.length - 1] === 0 ? page1 : page2;
      return [];
    });

    const csvRes = await service.exportCsv(LIB_ID, { branchId: BRANCH_A }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A });
    assert.equal(csvRes.data.filename, 'manager-whatsapp-logs-2026-12-21.csv');
    assert.equal(csvRes.data.count, 102);
    assert.equal(csvRes.data.totalMatching, 102);
    assert.equal(csvRes.data.truncated, false);
    assert.equal(csvRes.data.csv.startsWith('\uFEFF'), true);
    assert.equal(csvRes.data.csv.includes('\r\n'), true);
    assert.ok(csvRes.data.csv.includes(`"'=CMD|calc"`));
    assert.ok(csvRes.data.csv.includes(`"'+HYPERLINK(""evil"")"`));
    assert.ok(csvRes.data.csv.includes(`"'  =SUM(A1:A2)"`));
  });

  it('enforces FOR UPDATE, cross-branch 403, masked audit_logs, and registered outbox event on resend', async () => {
    const cross = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE')) {
        return [{ id: LOG_ID, branch_id: BRANCH_B, member_id: null, template_id: null, recipient_phone: '9876543210', status: 'FAILED', message_type: 'notice', dispatch_mode: 'AUTO_API_SINGLE', message_content: 'Hi', revision: 0 }];
      }
      return [];
    });
    await assert.rejects(
      () => cross.service.resendMessage(LIB_ID, LOG_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER' }),
      ManagerCommunicationWhatsappLogsForbiddenException,
    );

    const alreadySent = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE')) {
        return [{ id: LOG_ID, branch_id: BRANCH_A, member_id: null, template_id: null, recipient_phone: '9876543210', status: 'SENT', message_type: 'notice', dispatch_mode: 'AUTO_API_SINGLE', message_content: 'Hi', revision: 0 }];
      }
      return [];
    });
    await assert.rejects(
      () => alreadySent.service.resendMessage(LIB_ID, LOG_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER' }),
      ManagerCommunicationWhatsappLogsConflictException,
    );

    const same = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE')) {
        return [{ id: LOG_ID, branch_id: BRANCH_A, member_id: ACTOR_ID, template_id: null, recipient_phone: '9876543210', status: 'FAILED', message_type: 'fee_reminder', dispatch_mode: 'AUTO_API_SINGLE', message_content: 'Pay fee', revision: 0 }];
      }
      if (sql.includes('FROM public.admin_whatsapp_logs w')) {
        return [makeLogRow({ status: 'QUEUED', errorMessage: null })];
      }
      return [];
    });

    const res = await same.service.resendMessage(LIB_ID, LOG_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER', requestId: LOG_ID });
    assert.equal(res.data.status, 'QUEUED');
    assert.ok(same.queries.some((q) => q.sql.includes("'QUEUED'::public.admin_whatsapp_logs_status_enum")));
    const audit = same.queries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(audit);
    assert.ok(String(audit.params[7]).includes('recipientPhoneMasked'));
    assert.equal(String(audit.params[7]).includes('9876543210'), false);
    const outbox = same.queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params[2], MANAGER_WHATSAPP_LOGS_EVENTS.DISPATCHED);
  });

  it('propagates DB errors and rejects missing/invalid records without fake fallbacks', async () => {
    const missing = makeService(async () => []);
    await assert.rejects(() => missing.service.resendMessage(LIB_ID, LOG_ID), ManagerCommunicationWhatsappLogsNotFoundException);
    await assert.rejects(() => missing.service.listLogs('bad-uuid', {}), ManagerCommunicationWhatsappLogsValidationException);

    const unavailable = new ManagerCommunicationWhatsappLogsService(
      undefined,
      new ManagerCommunicationWhatsappLogsRepository(),
      new ManagerCommunicationWhatsappLogsReadRepository(),
    );
    await assert.rejects(() => unavailable.listLogs(LIB_ID, {}), ManagerCommunicationWhatsappLogsDatabaseUnavailableException);

    const failing = makeService(async () => {
      throw new Error('pg timeout');
    });
    await assert.rejects(() => failing.service.listLogs(LIB_ID, {}), ManagerCommunicationWhatsappLogsTransactionFailedException);
  });

  it('aligns WhatsApp config check with CoreWhatsappCloudAdapter env vars and registers all 7 outbox event types', () => {
    const prevToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const prevPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const prevApiUrl = process.env.WHATSAPP_API_URL;
    try {
      process.env.WHATSAPP_ACCESS_TOKEN = 'tok-test';
      delete process.env.WHATSAPP_PHONE_NUMBER_ID;
      process.env.WHATSAPP_API_URL = 'https://legacy.example/wa';
      assert.equal(isWhatsappProviderConfigured(), false);

      process.env.WHATSAPP_PHONE_NUMBER_ID = '123456789';
      delete process.env.WHATSAPP_API_URL;
      assert.equal(isWhatsappProviderConfigured(), true);
    } finally {
      if (prevToken === undefined) delete process.env.WHATSAPP_ACCESS_TOKEN; else process.env.WHATSAPP_ACCESS_TOKEN = prevToken;
      if (prevPhoneId === undefined) delete process.env.WHATSAPP_PHONE_NUMBER_ID; else process.env.WHATSAPP_PHONE_NUMBER_ID = prevPhoneId;
      if (prevApiUrl === undefined) delete process.env.WHATSAPP_API_URL; else process.env.WHATSAPP_API_URL = prevApiUrl;
    }

    const expectedEvents = [
      'ADMIN.SETTINGS_PROFILE.ACCOUNT_UPDATED',
      'ADMIN.STAFF_PAYROLL.AUTO_GENERATED',
      'ADMIN.SETTINGS_SUPPORT.TICKET_CLOSED',
      'ADMIN.SETTINGS_SUPPORT.TICKET_REOPENED',
      'ADMIN.SETTINGS_SECURITY.MFA_ENABLED',
      'ADMIN.SETTINGS_SECURITY.MFA_DISABLED',
      'COMMUNICATION.NOTIFICATION.UNREAD',
    ] as const;
    for (const evt of expectedEvents) {
      assert.ok(ADMIN_DOMAIN_EVENT_TYPES.includes(evt), `missing in ADMIN_DOMAIN_EVENT_TYPES: ${evt}`);
      assert.doesNotThrow(() => assertRegisteredEvent(evt, 1));
    }
  });
});
