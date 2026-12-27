// RESPONSIBILITY: Behavioral unit tests for settings-help-support isolation, contact sync, attachment append+authz, reply/status, public roles, RAG, and honest DB ping.
// FLOW: node/tsx test runner -> manager-settings-help-support.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_HELP_SUPPORT_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import {
  CreateManagerSupportTicketDto,
  ReplyManagerSupportTicketDto,
  UpdateManagerSupportTicketStatusDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import {
  ManagerSettingsHelpSupportConflictException,
  ManagerSettingsHelpSupportDatabaseUnavailableException,
  ManagerSettingsHelpSupportForbiddenException,
  ManagerSettingsHelpSupportNotFoundException,
  ManagerSettingsHelpSupportTransactionFailedException,
  ManagerSettingsHelpSupportValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';
import { mapManagerSettingsHelpSupportListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-mappers/manager-settings-help-support-rag.mapper.js';
import { sanitizeManagerTicketRow } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-sync.helper.js';
import { ManagerSettingsHelpSupportRepository } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';
import { MANAGERSETTINGSHELPSUPPORT_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/fixtures/manager-settings-help-support-8states.fixture.js';
import { createManagerSettingsHelpSupportHarness } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/harness/manager-settings-help-support.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const TKT_ID = '44444444-4444-4444-8444-444444444444';
const SA_TKT_ID = '66666666-6666-4666-8666-666666666666';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';

describe('ManagerSettingsHelpSupport behavioral unit suite', () => {
  it('provides 8-state fixture, dotted exceptions, and empty totalPages=0 pagination', () => {
    assert.equal(Object.keys(MANAGERSETTINGSHELPSUPPORT_8_STATES).length, 8);
    assert.equal(createManagerSettingsHelpSupportHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(new ManagerSettingsHelpSupportValidationException().errorCode, 'MANAGER.SUPPORT.VALIDATION_FAILED');
    assert.equal(new ManagerSettingsHelpSupportForbiddenException().getStatus(), 403);
    assert.equal(new ManagerSettingsHelpSupportConflictException().getStatus(), 409);
    assert.equal(new ManagerSettingsHelpSupportNotFoundException().getStatus(), 404);
    assert.equal(new ManagerSettingsHelpSupportDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerSettingsHelpSupportTransactionFailedException().getStatus(), 500);
  });

  it('strips PII and libraryId while preserving RAG envelope', () => {
    const rag = mapManagerSettingsHelpSupportListToRag({
      success: true,
      data: [{ id: TKT_ID, ticketCode: 'TKT-1', subject: 'WiFi down', email: 'a@b.com', libraryId: LIB_ID }],
      meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    }) as { format: string; meta: { total: number }; data: Array<{ title: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.total, 1);
    assert.equal(rag.data[0].title, 'WiFi down');
    assert.equal('email' in rag.data[0].metadata, false);
    assert.equal('libraryId' in rag.data[0].metadata, false);
  });

  it('keeps manager, branch_manager, admin, and superadmin public replies while dropping internal notes', () => {
    const row = sanitizeManagerTicketRow({
      id: TKT_ID, branchId: BR_A, ticketCode: 'TKT-1', category: 'Tech', subject: 'Test', description: 'Body',
      repliesCount: 5, priority: 'HIGH', status: 'OPEN', createdAt: '2026-12-21',
      messages: [
        { id: '1', sender: 'Mgr', role: 'manager', timestamp: '2026-12-21', text: 'Manager reply' },
        { id: '2', sender: 'HQ', role: 'superadmin', timestamp: '2026-12-21', text: 'SuperAdmin reply' },
        { id: '3', sender: 'Adm', role: 'admin', timestamp: '2026-12-21', text: 'Admin reply' },
        { id: '4', sender: 'Secret', role: 'support_agent', timestamp: '2026-12-21', text: 'Internal', isInternalNote: true },
      ] as never,
    });
    assert.equal(row.messages?.length, 3);
    assert.deepEqual(row.messages?.map((m) => m.role), ['manager', 'superadmin', 'admin']);
  });

  it('validates create/reply/status DTOs and enforces cross-branch 403 before attachment disk write', async () => {
    assert.ok((await validate(plainToInstance(CreateManagerSupportTicketDto, { category: 'Tech', subject: 'x'.repeat(181), description: 'desc' }))).length > 0);
    assert.ok((await validate(plainToInstance(ReplyManagerSupportTicketDto, { message: 'a' }))).length > 0);
    assert.equal((await validate(plainToInstance(ReplyManagerSupportTicketDto, { message: 'Follow-up update' }))).length, 0);
    assert.equal((await validate(plainToInstance(UpdateManagerSupportTicketStatusDto, { status: 'CLOSED' }))).length, 0);

    const repo = new ManagerSettingsHelpSupportRepository();
    const fakeEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_support_tickets') && sql.includes('LIMIT 1')) {
          return [{ id: TKT_ID, branchId: BR_B, createdByRole: 'MANAGER', ticketCode: 'TKT-2', category: 'Tech', subject: 'Other branch', description: 'd', repliesCount: 0, priority: 'MEDIUM', status: 'OPEN', createdAt: '2026-12-21' }];
        }
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => unknown) => fn(fakeEm) };
    const service = new ManagerSettingsHelpSupportService(fakeDs as never, repo);

    await assert.rejects(() => service.listTickets(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A, actorId: ACTOR_ID }), ManagerSettingsHelpSupportForbiddenException);
    await assert.rejects(() => service.getTicketById(LIB_ID, TKT_ID, { actorBranchId: BR_A, actorId: ACTOR_ID }), ManagerSettingsHelpSupportForbiddenException);
    // Must reject with 403 BEFORE inspecting/saving empty/missing file bytes.
    await assert.rejects(() => service.uploadTicketAttachment(LIB_ID, TKT_ID, undefined, { actorBranchId: BR_A, actorId: ACTOR_ID }), ManagerSettingsHelpSupportForbiddenException);
  });

  it('stores real library contact email on create (never ticketCode), handles reply/status, and guards attachment append', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSettingsHelpSupportRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('SELECT name, contact_email, contact_phone FROM public.libraries')) {
          return [{ name: 'Central Library', contact_email: 'owner@central.example', contact_phone: '9999999999' }];
        }
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        if (sql.includes('FOR UPDATE')) {
          return [{ id: TKT_ID, branchId: BR_A, ticketCode: 'TKT-TEST', status: 'OPEN', createdByRole: 'MANAGER', superadminTicketId: SA_TKT_ID, previousStorageKey: null }];
        }
        if (sql.includes('FROM public.admin_support_tickets') && sql.includes('LIMIT 1')) {
          return [{ id: String(params[1]), branchId: BR_A, ticketCode: 'TKT-TEST', category: 'Tech', subject: 'Issue', description: 'Body', repliesCount: 0, priority: 'HIGH', status: 'OPEN', createdAt: '2026-12-21', createdByRole: 'MANAGER' }];
        }
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => Promise<unknown>) => fn(fakeEm) };
    const service = new ManagerSettingsHelpSupportService(fakeDs as never, repo);

    const created = await service.createTicket(
      LIB_ID,
      { branchId: BR_A, category: 'Tech', subject: '<b>Issue</b>', description: 'Body', priority: 'HIGH' },
      { actorBranchId: BR_A, actorId: 'non-uuid-actor', actorRole: 'MANAGER' },
    );
    assert.equal(created.statusCode, 201);
    const saInsert = queries.find((q) => q.sql.includes('INSERT INTO public.superadmin_support_tickets_records'));
    assert.ok(saInsert);
    assert.equal(saInsert.params[7], 'owner@central.example');

    await service.replyToTicket(LIB_ID, TKT_ID, { message: 'Still investigating' }, { actorBranchId: BR_A, actorId: ACTOR_ID });
    assert.equal(queries.some((q) => q.sql.includes('UPDATE public.superadmin_support_tickets_records') && q.sql.includes('AND library_id = $3')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_HELP_SUPPORT_EVENTS.TICKET_REPLIED)), true);

    await service.updateTicketStatus(LIB_ID, TKT_ID, { status: 'CLOSED' }, { actorBranchId: BR_A, actorId: ACTOR_ID });
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_HELP_SUPPORT_EVENTS.TICKET_CLOSED)), true);

    await repo.attachFileToTicket(fakeEm as never, LIB_ID, TKT_ID, BR_A, { storageKey: 'k1', displayName: 'doc.pdf', mimeType: 'application/pdf', sizeBytes: 120 });
    assert.equal(queries.some((q) => q.sql.includes("attachments_list = CASE WHEN jsonb_typeof(attachments_list) = 'array' THEN attachments_list || $2::jsonb") && q.sql.includes('AND library_id = $3')), true);
  });

  it('labels DB probe honestly in getSystemStatus without fake QR/Ledger health', async () => {
    const repo = new ManagerSettingsHelpSupportRepository();
    const okDs = { isInitialized: true, manager: { query: async () => [{ ok: 1 }] } };
    const service = new ManagerSettingsHelpSupportService(okDs as never, repo);
    const status = await service.getSystemStatus(LIB_ID);
    assert.equal(status.data.databaseConnected, true);
    assert.equal(status.data.services.length, 1);
    assert.equal(status.data.services[0].name, 'PostgreSQL Database Connectivity');
  });

  it('lists platform announcements from superadmin_communication_notices_records targeted to MANAGER', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSettingsHelpSupportRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        if (sql.includes('superadmin_communication_notices_records')) {
          return [{ id: 'n-1', title: 'Platform Update', message: 'Maintenance window', priority: 'STANDARD', createdAt: '2026-12-26' }];
        }
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm };
    const service = new ManagerSettingsHelpSupportService(fakeDs as never, repo);
    const res = await service.listAnnouncements(LIB_ID, { page: 1, limit: 100 }, { actorBranchId: BR_A, actorId: ACTOR_ID });
    assert.equal(res.statusCode, 200);
    assert.equal(res.data.length, 1);
    assert.equal(queries.some((q) => q.sql.includes('public.admin_notices')), false);
    assert.equal(queries.some((q) => q.sql.includes('public.superadmin_communication_notices_records') && q.sql.includes('["MANAGER"]')), true);
  });
});
