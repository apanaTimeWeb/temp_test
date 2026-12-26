// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG redaction, auth, locking, audit, outbox, and error mapping for communication-whatsapp-templates.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Logger } from '@nestjs/common';

import { ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-tests/fixtures/admin-communication-whatsapp-templates-8states.fixture.js';
import { createAdminCommunicationWhatsappTemplatesHarness } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-tests/harness/admin-communication-whatsapp-templates.harness.js';
import {
  extractWhatsappTemplateTokens,
  mapAdminWhatsappTemplateRow,
  normalizeWhatsappTemplateCategory,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates.mapper.js';
import { mapAdminCommunicationWhatsappTemplatesListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates-rag.mapper.js';
import { AdminCommunicationWhatsappTemplatesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.js';
import { AdminCommunicationWhatsappTemplatesService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-services/admin-communication-whatsapp-templates.service.js';
import { AdminCommunicationWhatsappTemplatesSeedStarter1796600000152 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-migrations/1796600000152-AdminCommunicationWhatsappTemplates-SeedStarterTemplates.js';
import {
  AdminWhatsappTemplatesConflictException,
  AdminWhatsappTemplatesNotFoundException,
  AdminWhatsappTemplatesTransactionFailedException,
  AdminWhatsappTemplatesUnauthorizedException,
  AdminWhatsappTemplatesValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';
import { ADMIN_WA_TEMPLATES_EVENTS } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const ACTOR_ID = '22222222-2222-4222-8222-222222222222';
const TPL_ID = '33333333-3333-4333-8333-333333333333';

const BASE_ROW = {
  id: TPL_ID,
  library_id: LIB_ID,
  template_key: 'fee_reminder',
  title: 'Monthly Fee Reminder',
  category: 'Finance',
  icon: '💬',
  body: 'Hi {name}, please clear Rs.{amount}.',
  trigger_event: 'FINANCE.PAYMENT.DUE',
  dispatch_mode: 'AUTO_API_SINGLE',
  revision: 0,
  created_at: '2026-06-01T10:00:00.000Z',
  updated_at: '2026-06-01T10:00:00.000Z',
};

describe('AdminCommunicationWhatsappTemplates unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationWhatsappTemplatesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag (array and envelope)', () => {
    const ragArr = mapAdminCommunicationWhatsappTemplatesListToRag([
      { ...ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.populated.items[0], recipientPhone: '9876543210', templateKey: 'welcome' },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(ragArr.length, 1);
    assert.equal(ragArr[0].source, 'admin-communication-whatsapp-templates');
    assert.equal('email' in ragArr[0].metadata, false);
    assert.equal('recipientPhone' in ragArr[0].metadata, false);

    const ragEnv = mapAdminCommunicationWhatsappTemplatesListToRag({
      success: true,
      data: [{ id: TPL_ID, templateKey: 'fee_reminder', title: 'Fee Reminder', email: 'secret@x.com' }],
    }) as { format: string; data: Array<{ title: string; metadata: Record<string, unknown> }> };
    assert.equal(ragEnv.format, 'rag');
    assert.equal(ragEnv.data[0].title, 'Fee Reminder');
    assert.equal('email' in ragEnv.data[0].metadata, false);
  });

  it('fails closed on missing libraryId and escapes LIKE wildcards with deterministic sort', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('SELECT 1 FROM public.admin_whatsapp_templates')) return [{ '?column?': 1 }];
        if (sql.includes('COUNT(*)')) return [{ total: '3' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const service = new AdminCommunicationWhatsappTemplatesService(mockDs, new AdminCommunicationWhatsappTemplatesRepository());

    await assert.rejects(() => service.listTemplates(undefined), AdminWhatsappTemplatesValidationException);

    const res = await service.listTemplates(LIB_ID, 'Finance', 'AUTO_API_SINGLE', 2, 10, '50%_off\\now');
    assert.equal(res.meta?.total, 3);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    const listQueries = queries.filter((q) => !q.sql.includes('SELECT 1 FROM public.admin_whatsapp_templates'));
    assert.equal(listQueries.length, 2);
    assert.equal(listQueries[0]?.params[0], LIB_ID);
    assert.equal(listQueries[0]?.params[3], '%50\\%\\_off\\\\now%');
    assert.match(listQueries[0]?.sql ?? '', /ESCAPE '\\'/);
    assert.match(listQueries[0]?.sql ?? '', /COALESCE\(NULLIF\(BTRIM\(category\), ''\), 'GENERAL'\)/);
    assert.match(listQueries[1]?.sql ?? '', /ORDER BY created_at ASC, id ASC/);
    assert.match(listQueries[0]?.sql ?? '', /::public\.admin_whatsapp_templates_dispatch_mode_enum/);

    // Verify brand-new empty library triggers idempotent 7 starter template inserts
    const seedQueries: string[] = [];
    const emptyDs = {
      isInitialized: true,
      manager: {
        query: async (sql: string) => {
          seedQueries.push(sql);
          if (sql.includes('COUNT(*)')) return [{ total: '0' }];
          return [];
        },
      },
    } as unknown as DataSource;
    const seedService = new AdminCommunicationWhatsappTemplatesService(emptyDs, new AdminCommunicationWhatsappTemplatesRepository());
    await seedService.listTemplates(LIB_ID);
    assert.equal(seedQueries.filter((s) => s.includes('INSERT INTO public.admin_whatsapp_templates')).length, 7);

    assert.equal(normalizeWhatsappTemplateCategory('   '), null);
    assert.equal(normalizeWhatsappTemplateCategory(undefined), null);
    assert.equal(normalizeWhatsappTemplateCategory('  Finance  '), 'Finance');
    assert.deepEqual(
      extractWhatsappTemplateTokens('Hi {name}, {libraryname} {planname} fee {amount} due on {duedate} ({DUEDATE})'),
      ['name', 'libraryname', 'planname', 'amount', 'duedate'],
    );
    const mapped = mapAdminWhatsappTemplateRow({ ...BASE_ROW, category: '   ', body: 'Hi {name}, {planname} due {duedate} at {libraryname}.' });
    assert.equal(mapped.category, null);
    assert.deepEqual(mapped.placeholders, ['name', 'planname', 'duedate', 'libraryname']);
  });

  it('requires verified actor UUID (401) for all mutations', async () => {
    const mockDs = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    const service = new AdminCommunicationWhatsappTemplatesService(mockDs, new AdminCommunicationWhatsappTemplatesRepository());

    await assert.rejects(
      () => service.createTemplate(LIB_ID, { templateKey: 'k', title: 'T', body: 'B' }, undefined),
      AdminWhatsappTemplatesUnauthorizedException,
    );
    await assert.rejects(
      () => service.updateTemplate(LIB_ID, TPL_ID, { title: 'Updated' }, { actorId: 'bad-id' }),
      AdminWhatsappTemplatesUnauthorizedException,
    );
    await assert.rejects(
      () => service.deleteTemplate(LIB_ID, TPL_ID, {}),
      AdminWhatsappTemplatesUnauthorizedException,
    );
  });

  it('runs create, update, and soft-delete inside transactions with FOR UPDATE, audit_logs, and Rule 50 outbox events', async () => {
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    let txCount = 0;
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_whatsapp_templates')) return [BASE_ROW];
        if (sql.includes('INSERT INTO public.audit_logs')) return [];
        if (sql.includes('INSERT INTO public.outbox_events')) return [];
        if (sql.includes('LOWER(template_key)')) return [];
        if (sql.includes('FOR UPDATE')) return [BASE_ROW];
        if (sql.includes('UPDATE public.admin_whatsapp_templates') && sql.includes('deleted_at = NOW()')) return [{ id: TPL_ID }];
        if (sql.includes('UPDATE public.admin_whatsapp_templates')) return [{ ...BASE_ROW, dispatch_mode: 'MANUAL_FREE_WEB', revision: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      manager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => {
        txCount += 1;
        return cb(manager);
      },
    } as unknown as DataSource;
    const service = new AdminCommunicationWhatsappTemplatesService(ds, new AdminCommunicationWhatsappTemplatesRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'LIBRARY_OWNER', ipAddress: '203.0.113.10, 10.0.0.1' };

    const created = await service.createTemplate(
      LIB_ID,
      { templateKey: 'fee_reminder', title: 'Monthly Fee Reminder', category: 'Finance', body: 'Hi {name}.', dispatchMode: 'AUTO_API_SINGLE' },
      actor,
    );
    assert.equal(created.data.dispatchMode, 'AUTO_API_SINGLE');

    const updated = await service.updateTemplate(LIB_ID, TPL_ID, { dispatchMode: 'MANUAL_FREE_WEB', expectedRevision: 0 }, actor);
    assert.equal(updated.data.dispatchMode, 'MANUAL_FREE_WEB');
    assert.equal(updated.data.revision, 1);

    const staleService = (() => {
      const m = { query: async (sql: string) => (sql.includes('FOR UPDATE') ? [{ ...BASE_ROW, revision: 3 }] : []) } as unknown as EntityManager;
      const d = { isInitialized: true, manager: m, transaction: async <T>(cb: (em: EntityManager) => Promise<T>) => cb(m) } as unknown as DataSource;
      return new AdminCommunicationWhatsappTemplatesService(d, new AdminCommunicationWhatsappTemplatesRepository());
    })();
    await assert.rejects(
      () => staleService.updateTemplate(LIB_ID, TPL_ID, { title: 'Race', expectedRevision: 1 }, actor),
      AdminWhatsappTemplatesConflictException,
    );

    const deleted = await service.deleteTemplate(LIB_ID, TPL_ID, actor);
    assert.equal(deleted.data.id, TPL_ID);

    assert.equal(txCount, 3);
    const outboxEvents = executed
      .filter((q) => q.sql.includes('INSERT INTO public.outbox_events'))
      .map((q) => q.params[2]);
    assert.deepEqual(outboxEvents, [
      ADMIN_WA_TEMPLATES_EVENTS.CREATED,
      ADMIN_WA_TEMPLATES_EVENTS.UPDATED,
      ADMIN_WA_TEMPLATES_EVENTS.DELETED,
    ]);
    const firstOutbox = executed.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    const firstPayload = JSON.parse(String(firstOutbox?.params[4] ?? '{}')) as Record<string, unknown>;
    assert.equal(firstPayload.eventName, ADMIN_WA_TEMPLATES_EVENTS.CREATED);
    assert.equal(typeof firstPayload.eventId, 'string');
    assert.deepEqual(firstPayload.tenantScope, { libraryId: LIB_ID });
    assert.equal(firstPayload.correlationId, firstPayload.requestId);
    const auditOps = executed
      .filter((q) => q.sql.includes('INSERT INTO public.audit_logs'))
      .map((q) => q.params[4]);
    assert.deepEqual(auditOps, [
      ADMIN_WA_TEMPLATES_EVENTS.CREATED,
      ADMIN_WA_TEMPLATES_EVENTS.UPDATED,
      ADMIN_WA_TEMPLATES_EVENTS.DELETED,
    ]);
    const auditLogs = executed.filter((q) => q.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(auditLogs.every((q) => q.sql.includes(', detail, ip_address') && q.sql.includes('$11::inet')));
    assert.ok(auditLogs.every((q) => q.params[10] === '203.0.113.10'));
    assert.match(String(auditLogs[0]?.params[9] ?? ''), /Created WhatsApp template/);
    assert.match(String(auditLogs[1]?.params[9] ?? ''), /Updated WhatsApp template/);
    assert.match(String(auditLogs[2]?.params[9] ?? ''), /Deleted WhatsApp template/);
    assert.equal(executed.filter((q) => q.sql.includes('FOR UPDATE')).length, 2);

    // Invalid/spoofed IP must fail closed to null rather than crashing ::inet cast
    const badIpAudit: unknown[] = [];
    const badIpMgr = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('INSERT INTO public.admin_whatsapp_templates')) return [BASE_ROW];
        if (sql.includes('INSERT INTO public.audit_logs')) { badIpAudit.push(params[10]); return []; }
        return [];
      },
    } as unknown as EntityManager;
    const badIpDs = { isInitialized: true, manager: badIpMgr, transaction: async <T>(cb: (em: EntityManager) => Promise<T>) => cb(badIpMgr) } as unknown as DataSource;
    await new AdminCommunicationWhatsappTemplatesService(badIpDs, new AdminCommunicationWhatsappTemplatesRepository()).createTemplate(
      LIB_ID, { templateKey: 'safe_ip', title: 'Safe IP', body: 'Hello' }, { actorId: ACTOR_ID, actorRole: 'ADMIN', ipAddress: 'not-an-ip; DROP TABLE' },
    );
    assert.equal(badIpAudit[0], null);
  });

  it('rejects empty update patch, blank title, duplicate key (409), missing row (404), and maps PG errors safely', async () => {
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };
    const makeService = (queryFn: (sql: string) => Promise<unknown>) => {
      const m = { query: queryFn } as unknown as EntityManager;
      const ds = { isInitialized: true, manager: m, transaction: async <T>(cb: (em: EntityManager) => Promise<T>) => cb(m) } as unknown as DataSource;
      return new AdminCommunicationWhatsappTemplatesService(ds, new AdminCommunicationWhatsappTemplatesRepository());
    };

    const noopService = makeService(async () => []);
    await assert.rejects(() => noopService.updateTemplate(LIB_ID, TPL_ID, {}, actor), AdminWhatsappTemplatesValidationException);
    await assert.rejects(() => noopService.updateTemplate(LIB_ID, TPL_ID, { title: '   ' }, actor), AdminWhatsappTemplatesValidationException);
    await assert.rejects(() => noopService.updateTemplate(LIB_ID, TPL_ID, { title: 'Valid' }, actor), AdminWhatsappTemplatesNotFoundException);
    await assert.rejects(() => noopService.deleteTemplate(LIB_ID, TPL_ID, actor), AdminWhatsappTemplatesNotFoundException);

    const dupService = makeService(async (sql) => (sql.includes('LOWER(template_key)') ? [{ id: TPL_ID, is_soft_deleted: true }] : []));
    await assert.rejects(
      () => dupService.createTemplate(LIB_ID, { templateKey: 'fee_reminder', title: 'T', body: 'B' }, actor),
      AdminWhatsappTemplatesConflictException,
    );

    const pg23505Service = makeService(async (sql) => {
      if (sql.includes('LOWER(template_key)')) return [];
      throw Object.assign(new Error('duplicate key value violates unique constraint'), { code: '23505' });
    });
    await assert.rejects(
      () => pg23505Service.createTemplate(LIB_ID, { templateKey: 'fee_reminder', title: 'T', body: 'B' }, actor),
      AdminWhatsappTemplatesConflictException,
    );

    const pg22P02Service = makeService(async () => {
      throw Object.assign(new Error('invalid input syntax'), { code: '22P02' });
    });
    await assert.rejects(() => pg22P02Service.listTemplates(LIB_ID), AdminWhatsappTemplatesValidationException);

    const logged: string[] = [];
    const origWarn = Logger.prototype.warn;
    Logger.prototype.warn = function (msg: unknown) {
      logged.push(String(msg));
    };
    try {
      const dbFailService = makeService(async () => {
        throw new Error('connection reset by peer');
      });
      await assert.rejects(() => dbFailService.listTemplates(LIB_ID), AdminWhatsappTemplatesTransactionFailedException);
      assert.equal(logged.length, 1);
      assert.equal(logged[0], 'WA_TEMPLATES_DB_ERROR name=Error pgCode=none');
      assert.ok(!logged[0]?.includes('connection reset'));
    } finally {
      Logger.prototype.warn = origWarn;
    }
  });

  it('uses explicit parameter casts in migration 1796600000152 to avoid PostgreSQL 42P08', async () => {
    const sqls: string[] = [];
    const runner = {
      query: async (sql: string) => {
        sqls.push(sql);
        return [];
      },
    } as unknown as import('typeorm').QueryRunner;
    await new AdminCommunicationWhatsappTemplatesSeedStarter1796600000152().up(runner);
    assert.equal(sqls.length, 7);
    for (const sql of sqls) {
      assert.ok(sql.includes('$1::varchar(64)'));
      assert.ok(sql.includes('LOWER($1::text)'));
      assert.ok(sql.includes('$7::public.admin_whatsapp_templates_dispatch_mode_enum'));
    }
  });
});
