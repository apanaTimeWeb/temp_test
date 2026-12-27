// RESPONSIBILITY: Behavioral unit tests covering 8 states, pagination meta, RAG PII scrubbing, DTO sanitization, WRITE rate tier, branch isolation, FOR UPDATE, explicit enum casts, audit/outbox, and DB error propagation.

import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_WHATSAPP_TEMPLATES_EVENTS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import { ManagerCommunicationWhatsappTemplatesQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-controllers/manager-communication-whatsapp-templates.controller.js';
import {
  SendTestManagerWhatsappTemplateDto,
  UpdateManagerWhatsappTemplateDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.js';
import {
  ManagerCommunicationWhatsappTemplatesConflictException,
  ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException,
  ManagerCommunicationWhatsappTemplatesForbiddenException,
  ManagerCommunicationWhatsappTemplatesNotFoundException,
  ManagerCommunicationWhatsappTemplatesTransactionFailedException,
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';
import {
  extractWhatsappTemplateTokens,
  findUnknownWhatsappTemplateTokens,
  ManagerCommunicationWhatsappTemplatesMapper,
  normalizeWhatsappTemplateCategory,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates.mapper.js';
import { mapManagerCommunicationWhatsappTemplatesListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates-rag.mapper.js';
import { ManagerCommunicationWhatsappTemplatesReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates-read.repository.js';
import { ManagerCommunicationWhatsappTemplatesRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.js';
import { ManagerCommunicationWhatsappTemplatesService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-services/manager-communication-whatsapp-templates.service.js';
import { MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-tests/fixtures/manager-communication-whatsapp-templates-8states.fixture.js';
import { createManagerCommunicationWhatsappTemplatesHarness } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-tests/harness/manager-communication-whatsapp-templates.harness.js';

import type { DataSource } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = '22222222-2222-4222-8222-222222222222';
const BRANCH_B = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const TPL_ID = '55555555-5555-4555-8555-555555555555';
const MODULE_ROOT = path.resolve(import.meta.dirname, '../..');

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function makeTemplateRow(overrides: Record<string, unknown> = {}) {
  return {
    id: TPL_ID,
    templateKey: 'fee_due_reminder',
    title: 'Fee Due Reminder',
    category: 'Due reminder',
    icon: 'bell',
    body: 'Hi {{student_name}}, fee due is {{amount}}.',
    triggerEvent: 'FEE_DUE',
    dispatchMode: 'AUTO_API_SINGLE',
    revision: 1,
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
  const service = new ManagerCommunicationWhatsappTemplatesService(
    ds,
    new ManagerCommunicationWhatsappTemplatesRepository(),
    new ManagerCommunicationWhatsappTemplatesReadRepository(),
  );
  return { service, queries };
}

describe('ManagerCommunicationWhatsappTemplates unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.empty.total, 0);
    const meta = createManagerCommunicationWhatsappTemplatesHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('uses WRITE rate tier on command controller and returns envelope-wrapped PII-stripped RAG on both GET routes', async () => {
    const controllerRel = 'whatsapp-templates-controllers/manager-communication-whatsapp-templates-command.controller.ts';
    const compiledPath = path.join(MODULE_ROOT, controllerRel);
    const srcPath = compiledPath.replace(`${path.sep}dist${path.sep}`, `${path.sep}src${path.sep}`);
    const cmdSrc = fs.readFileSync(fs.existsSync(compiledPath) ? compiledPath : srcPath, 'utf8');
    assert.equal(cmdSrc.includes('RATE_TIERS.READ'), false);
    assert.match(cmdSrc, /RATE_TIERS\.WRITE/);
    assert.match(cmdSrc, /@Roles\(ManagerRole\.ADMIN, ManagerRole\.LIBRARY_OWNER, ManagerRole\.OWNER\)/);
    assert.equal(cmdSrc.includes('@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN, ManagerRole.LIBRARY_OWNER, ManagerRole.OWNER)\r\n  @ApiHeader({ name: \'Idempotency-Key\', required: true, description: \'Unique idempotency key for safe retries\' })\r\n  @Patch'), false);

    const rag = mapManagerCommunicationWhatsappTemplatesListToRag(
      MANAGERCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.populated.items,
    ) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-communication-whatsapp-templates');
    assert.equal('email' in rag[0].metadata, false);

    const { service } = makeService(async (sql) => {
      if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
      if (sql.includes('FROM public.admin_whatsapp_templates')) return [makeTemplateRow()];
      return [];
    });
    const ctrl = new ManagerCommunicationWhatsappTemplatesQueryController(service);
    const req = { tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID, roles: ['MANAGER'] }, requestId: TPL_ID };

    const listRag = (await ctrl.listTemplates(LIB_ID, { format: 'rag', page: 1, limit: 10 }, req)) as {
      success: boolean;
      format: string;
      meta: { total: number };
      data: Array<{ metadata: Record<string, unknown> }>;
    };
    assert.equal(listRag.success, true);
    assert.equal(listRag.format, 'rag');
    assert.equal(listRag.meta.total, 1);

    const previewRag = (await ctrl.previewTemplate(LIB_ID, TPL_ID, { studentName: 'Aarav', amount: 'INR 999', format: 'rag' }, req)) as {
      success: boolean;
      format: string;
      data: { metadata: Record<string, unknown> };
    };
    assert.equal(previewRag.success, true);
    assert.equal(previewRag.format, 'rag');
    assert.equal('renderedPreview' in previewRag.data.metadata, false);
    assert.equal('studentName' in previewRag.data.metadata, false);
  });

  it('sanitizes DTO text while preserving {{variable}} placeholders and validates Indian mobile numbers', async () => {
    const upd = plainToInstance(UpdateManagerWhatsappTemplateDto, {
      body: '  <b>Hello</b> {{student_name}}\u0007  ',
      title: '  Reminder  ',
      dispatchMode: 'MANUAL_FREE_WEB',
      expectedRevision: 1,
    });
    assert.deepEqual(await validate(upd), []);
    assert.equal(upd.body, 'Hello {{student_name}}');
    assert.equal(upd.title, 'Reminder');

    const missingRev = plainToInstance(UpdateManagerWhatsappTemplateDto, { body: 'Hello' });
    assert.ok((await validate(missingRev)).length > 0);

    const badPhone = plainToInstance(SendTestManagerWhatsappTemplateDto, { phone: '12345' });
    assert.ok((await validate(badPhone)).length > 0);
  });

  it('updates template with FOR UPDATE, explicit enum cast, revision bump, audit_logs, and registered outbox event', async () => {
    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE')) return [{ id: TPL_ID, title: 'Old', dispatchMode: 'AUTO_API_SINGLE', revision: 1 }];
      if (sql.includes('UPDATE public.admin_whatsapp_templates')) return [makeTemplateRow({ title: 'New', dispatchMode: 'MANUAL_FREE_WEB', revision: 2 })];
      return [];
    });

    const res = await service.updateTemplate(
      LIB_ID,
      TPL_ID,
      { body: 'Updated {{student_name}}', title: 'New', dispatchMode: 'MANUAL_FREE_WEB', expectedRevision: 1 },
      { actorId: ACTOR_ID, actorRole: 'ADMIN', requestId: TPL_ID },
    );

    assert.equal(res.data.revision, 2);
    assert.equal(res.data.dispatchMode, 'MANUAL_FREE_WEB');
    assert.ok(queries.some((q) => q.sql.includes('FOR UPDATE')));
    assert.ok(queries.some((q) => q.sql.includes('::public.admin_whatsapp_templates_dispatch_mode_enum')));
    assert.ok(queries.some((q) => q.sql.includes('revision = $6::int')));
    const audit = queries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
    assert.equal(audit?.params[3], MANAGER_WHATSAPP_TEMPLATES_EVENTS.UPDATED);
    assert.equal(audit?.params[4], 'admin_whatsapp_templates');
    const outbox = queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params[2], MANAGER_WHATSAPP_TEMPLATES_EVENTS.UPDATED);

    const stale = makeService(async (sql) => (sql.includes('FOR UPDATE') ? [{ id: TPL_ID, title: 'Old', dispatchMode: 'AUTO_API_SINGLE', revision: 4 }] : []));
    await assert.rejects(
      () => stale.service.updateTemplate(LIB_ID, TPL_ID, { body: 'Stale', expectedRevision: 1 }, { actorId: ACTOR_ID, actorRole: 'ADMIN' }),
      ManagerCommunicationWhatsappTemplatesConflictException,
    );

    const singleBrace = makeService(async (sql) => (sql.includes('FROM public.admin_whatsapp_templates') ? [makeTemplateRow({ body: 'Hi {name}, {planname} due {duedate} at {libraryname} ({amount}) seat {seat} ph {phone}.' })] : []));
    const previewRes = await singleBrace.service.previewTemplate(LIB_ID, TPL_ID, {
      studentName: 'Riya', amount: 'INR 500', dueDate: '2026-07-01', planName: 'Gold Monthly', libraryName: 'Central Library', seat: 'S-12', phone: '98******10',
    });
    assert.equal(previewRes.data.renderedPreview, 'Hi Riya, Gold Monthly due 2026-07-01 at Central Library (INR 500) seat S-12 ph 98******10.');
    assert.deepEqual(extractWhatsappTemplateTokens('Hi {name}, {planname} due {duedate} at {libraryname} {seat} {phone}.'), ['name', 'planname', 'duedate', 'libraryname', 'seat', 'phone']);
    assert.deepEqual(findUnknownWhatsappTemplateTokens('Hi {name}, {unknown_xyz}'), ['unknown_xyz']);
    assert.equal(normalizeWhatsappTemplateCategory(null), 'GENERAL');
    assert.equal(normalizeWhatsappTemplateCategory('   '), 'GENERAL');
    assert.equal(ManagerCommunicationWhatsappTemplatesMapper.toDomain(makeTemplateRow({ category: '' })).category, 'GENERAL');
    assert.equal(ManagerCommunicationWhatsappTemplatesMapper.toEntity({ category: '  ' }).category, null);
    const catFilter = makeService(async (sql) => (sql.includes('COUNT(*)::int AS total') ? [{ total: 0 }] : []));
    await catFilter.service.listTemplates(LIB_ID, { category: 'GENERAL' });
    assert.ok(catFilter.queries[0]?.sql.includes("COALESCE(NULLIF(BTRIM(category), ''), 'GENERAL')"));
  });

  it('blocks cross-branch test dispatch (403) and logs masked audit_logs + outbox event on valid dispatch', async () => {
    const cross = makeService(async () => []);
    await assert.rejects(
      () => cross.service.sendTestMessage(LIB_ID, TPL_ID, { phone: '9876543210', branchId: BRANCH_B }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A }),
      ManagerCommunicationWhatsappTemplatesForbiddenException,
    );

    const same = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_whatsapp_templates')) return [makeTemplateRow()];
      return [];
    });

    const res = await same.service.sendTestMessage(
      LIB_ID,
      TPL_ID,
      { phone: '9876543210', branchId: BRANCH_A, renderedMessage: 'PHISHING SPOOF https://evil.test' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'MANAGER', requestId: TPL_ID },
    );

    assert.equal(res.data.status, 'QUEUED');
    assert.equal(res.data.phone, '******3210');
    assert.equal(res.data.message.includes('evil.test'), false);
    assert.equal(res.data.message.includes('Test Student'), true);
    assert.ok(same.queries.some((q) => q.sql.includes("'QUEUED'::public.admin_whatsapp_logs_status_enum")));
    const audit = same.queries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(audit);
    assert.ok(String(audit.params[9]).includes('recipientPhoneMasked'));
    assert.equal(String(audit.params[9]).includes('9876543210'), false);
    const outbox = same.queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params[2], MANAGER_WHATSAPP_TEMPLATES_EVENTS.LOG_DISPATCHED);
  });

  it('propagates DB errors and rejects missing/invalid inputs without fake fallbacks', async () => {
    const missing = makeService(async () => []);
    await assert.rejects(() => missing.service.previewTemplate(LIB_ID, TPL_ID, {}), ManagerCommunicationWhatsappTemplatesNotFoundException);
    await assert.rejects(() => missing.service.listTemplates('invalid', {}), ManagerCommunicationWhatsappTemplatesValidationException);

    const unavailable = new ManagerCommunicationWhatsappTemplatesService(
      undefined,
      new ManagerCommunicationWhatsappTemplatesRepository(),
      new ManagerCommunicationWhatsappTemplatesReadRepository(),
    );
    await assert.rejects(() => unavailable.listTemplates(LIB_ID, {}), ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException);

    const failing = makeService(async () => {
      throw new Error('pg lost');
    });
    await assert.rejects(() => failing.service.listTemplates(LIB_ID, {}), ManagerCommunicationWhatsappTemplatesTransactionFailedException);
  });

  it('rejects malformed/unclosed braces, unknown tokens like {foobar}, and removing existing template placeholders on update while allowing all canonical tokens', async () => {
    const db = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE')) {
        return [{ id: TPL_ID, title: 'Fee Due', body: 'Hi {{student_name}}, due {{amount}}.', dispatchMode: 'AUTO_API_SINGLE', revision: 1 }];
      }
      if (sql.includes('UPDATE public.admin_whatsapp_templates')) {
        return [makeTemplateRow({ body: 'Hi {{student_name}}, due {{amount}} on {duedate} {shift} {seat} {plan} {branch} {date} {expiry} {phone} {smartid} {receipt} {url} {link} {days} {time} {libraryname} {name}.', revision: 2 })];
      }
      return [];
    });
    await assert.rejects(
      () => db.service.updateTemplate(LIB_ID, TPL_ID, { body: 'Hi {{student_name}, broken brace', expectedRevision: 1 }, { actorId: ACTOR_ID, actorRole: 'ADMIN' }),
      ManagerCommunicationWhatsappTemplatesValidationException,
    );
    await assert.rejects(
      () => db.service.updateTemplate(LIB_ID, TPL_ID, { body: 'Hi {{student_name}}, payment reminder.', expectedRevision: 1 }, { actorId: ACTOR_ID, actorRole: 'ADMIN' }),
      ManagerCommunicationWhatsappTemplatesValidationException,
    );
    await assert.rejects(
      () => db.service.updateTemplate(LIB_ID, TPL_ID, { body: 'Hi {{student_name}}, due {{amount}} {foobar}.', expectedRevision: 1 }, { actorId: ACTOR_ID, actorRole: 'ADMIN' }),
      (err: unknown) => err instanceof ManagerCommunicationWhatsappTemplatesValidationException && err.getStatus() === 400,
    );
    const validUpdate = await db.service.updateTemplate(
      LIB_ID,
      TPL_ID,
      {
        body: 'Hi {{student_name}}, due {{amount}} on {duedate} {shift} {seat} {plan} {branch} {date} {expiry} {phone} {smartid} {receipt} {url} {link} {days} {time} {libraryname} {name}.',
        expectedRevision: 1,
      },
      { actorId: ACTOR_ID, actorRole: 'ADMIN' },
    );
    assert.equal(validUpdate.data.revision, 2);
  });

  it('resets a template to canonical default body with revision bump, audit_logs, and outbox event', async () => {
    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FOR UPDATE')) return [{ id: TPL_ID, templateKey: 'fee_reminder', title: 'Fee Reminder', body: 'Custom', dispatchMode: 'MANUAL_FREE_WEB', revision: 3 }];
      if (sql.includes('UPDATE public.admin_whatsapp_templates')) return [makeTemplateRow({ templateKey: 'fee_reminder', body: 'Hi {name}, your pending fee of {amount} at {libraryname} is due on {duedate}. Please clear it to keep your seat active.', revision: 4 })];
      return [];
    });
    const res = await service.resetTemplateToDefault(LIB_ID, TPL_ID, 3, { actorId: ACTOR_ID, actorRole: 'ADMIN', requestId: TPL_ID });
    assert.equal(res.data.revision, 4);
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs') && q.params[3] === 'WHATSAPP_TEMPLATE_RESET_DEFAULT'));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params[2] === MANAGER_WHATSAPP_TEMPLATES_EVENTS.UPDATED));
  });
});
