// RESPONSIBILITY: Behavioral unit tests for settings-help-support isolation, enum casts, subject<=180, audit/outbox, RAG, pagination, and DB ping.
// FLOW: node/tsx test runner -> manager-settings-help-support.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_HELP_SUPPORT_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import { CreateManagerSupportTicketDto } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import {
  ManagerSettingsHelpSupportConflictException,
  ManagerSettingsHelpSupportDatabaseUnavailableException,
  ManagerSettingsHelpSupportForbiddenException,
  ManagerSettingsHelpSupportNotFoundException,
  ManagerSettingsHelpSupportTransactionFailedException,
  ManagerSettingsHelpSupportValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';
import { mapManagerSettingsHelpSupportListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-mappers/manager-settings-help-support-rag.mapper.js';
import { ManagerSettingsHelpSupportRepository } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';
import { MANAGERSETTINGSHELPSUPPORT_8_STATES } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/fixtures/manager-settings-help-support-8states.fixture.js';
import { createManagerSettingsHelpSupportHarness } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/harness/manager-settings-help-support.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const TKT_ID = '44444444-4444-4444-8444-444444444444';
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

  it('rejects invalid DTO subject>180/priority and enforces cross-branch 403 isolation', async () => {
    const tooLong = plainToInstance(CreateManagerSupportTicketDto, { category: 'Tech', subject: 'x'.repeat(181), description: 'desc' });
    const badPrio = plainToInstance(CreateManagerSupportTicketDto, { category: 'Tech', subject: 'ok', description: 'desc', priority: 'CRITICAL' });
    assert.ok((await validate(tooLong)).length > 0);
    assert.ok((await validate(badPrio)).length > 0);

    const repo = new ManagerSettingsHelpSupportRepository();
    const fakeEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_support_tickets') && sql.includes('LIMIT 1')) {
          return [{ id: TKT_ID, branchId: BR_B, ticketCode: 'TKT-2', category: 'Tech', subject: 'Other branch', description: 'd', repliesCount: 0, priority: 'MEDIUM', status: 'OPEN', createdAt: '2026-12-21' }];
        }
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => unknown) => fn(fakeEm) };
    const service = new ManagerSettingsHelpSupportService(fakeDs as never, repo);

    await assert.rejects(
      () => service.listTickets(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A, actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ManagerSettingsHelpSupportForbiddenException,
    );
    await assert.rejects(
      () => service.getTicketById(LIB_ID, TKT_ID, { actorBranchId: BR_A, actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ManagerSettingsHelpSupportForbiddenException,
    );
  });

  it('creates ticket with explicit enum casts, atomic audit_logs, registered outbox, and tenant-date announcements', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const repo = new ManagerSettingsHelpSupportRepository();
    const fakeEm = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BR_A }];
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        if (sql.includes('FROM public.admin_support_tickets') && sql.includes('LIMIT 1')) {
          return [{ id: String(params[1]), branchId: BR_A, ticketCode: 'TKT-TEST', category: 'Tech', subject: 'Issue', description: 'Body', repliesCount: 0, priority: 'HIGH', status: 'OPEN', createdAt: '2026-12-21' }];
        }
        return [];
      },
    };
    const fakeDs = { isInitialized: true, manager: fakeEm, transaction: async (fn: (em: typeof fakeEm) => Promise<unknown>) => fn(fakeEm) };
    const service = new ManagerSettingsHelpSupportService(fakeDs as never, repo);

    const created = await service.createTicket(
      LIB_ID,
      { branchId: BR_A, category: 'Tech', subject: '<b>Issue</b>', description: 'Body', priority: 'HIGH' },
      { actorBranchId: BR_A, actorId: ACTOR_ID, actorRole: 'MANAGER' },
    );
    assert.equal(created.statusCode, 201);
    assert.equal(queries.some((q) => q.sql.includes('::public.admin_support_tickets_priority_enum')), true);
    assert.equal(queries.some((q) => q.sql.includes('::public.admin_support_tickets_status_enum')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params.includes(MANAGER_HELP_SUPPORT_EVENTS.TICKET_CREATED)), true);

    const anns = await service.listAnnouncements(LIB_ID, { branchId: BR_A }, { actorBranchId: BR_A });
    assert.equal(anns.meta?.totalPages, 0);
    assert.equal(queries.some((q) => q.sql.includes('CURRENT_DATE')), false);
    assert.equal(queries.some((q) => q.sql.includes('valid_till >= $2::date')), true);
    assert.equal(queries.some((q) => q.sql.includes("COALESCE(status, 'PUBLISHED') = 'PUBLISHED'")), true);
  });

  it('pings DB in getSystemStatus and reports DEGRADED when SELECT 1 throws', async () => {
    const repo = new ManagerSettingsHelpSupportRepository();
    const failingDs = { isInitialized: true, manager: { query: async () => { throw new Error('boom'); } } };
    const service = new ManagerSettingsHelpSupportService(failingDs as never, repo);
    const status = await service.getSystemStatus(LIB_ID);
    assert.equal(status.data.databaseConnected, false);
    assert.equal(status.data.services[0].status, 'DEGRADED');

    const okDs = { isInitialized: true, manager: { query: async () => [{ ok: 1 }] } };
    const probed = new ManagerSettingsHelpSupportService(okDs as never, repo, {
      check: async () => ({ redis: false, outboxWorkersActive: true }),
    });
    const probeStatus = await probed.getSystemStatus(LIB_ID);
    assert.equal(probeStatus.data.databaseConnected, true);
    assert.equal(probeStatus.data.services.find((s) => s.name.startsWith('Redis'))?.status, 'DEGRADED');
    assert.equal(probeStatus.data.services.find((s) => s.name.startsWith('Outbox'))?.status, 'OPERATIONAL');
  });
});
