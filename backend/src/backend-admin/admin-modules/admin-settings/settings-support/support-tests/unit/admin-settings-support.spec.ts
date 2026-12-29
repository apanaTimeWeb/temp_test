// RESPONSIBILITY: Unit specification covering 8 states, RAG envelope, actor auth, priority normalization, SQL enum casts, audit/outbox, and error mapping for admin-settings-support.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSSUPPORT_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-tests/fixtures/admin-settings-support-8states.fixture.js';
import { createAdminSettingsSupportHarness } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-tests/harness/admin-settings-support.harness.js';
import { AdminSettingsSupportQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-controllers/admin-settings-support-query.controller.js';
import { mapAdminSettingsSupportListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support-rag.mapper.js';
import { AdminSettingsSupportMapper } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';
import { filterAdminPublicMessages } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support-sync.helper.js';
import { AdminSettingsSupportReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-read.repository.js';
import { AdminSettingsSupportWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';
import {
  AdminSettingsSupportIdempotencyConflictException,
  AdminSettingsSupportNotFoundException,
  AdminSettingsSupportUnauthorizedException,
  AdminSettingsSupportValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const TICKET_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR = { actorId: '44444444-4444-4444-8444-444444444444', actorRole: 'ADMIN' };

describe('AdminSettingsSupport unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSETTINGSSUPPORT_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSSUPPORT_8_STATES.empty.total, 0);
    const harness = createAdminSettingsSupportHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('redacts PII and preserves response envelope on ?format=rag for list and detail', async () => {
    const rag = mapAdminSettingsSupportListToRag([
      { id: TICKET_ID, ticketCode: 'SUP-90012A', subject: 'Gate scanner offline', contactEmail: 'a@lib.test', ipAddress: '10.0.0.12', status: 'OPEN' },
    ]) as Array<{ title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].title, 'Gate scanner offline');
    assert.equal('contactEmail' in rag[0].metadata, false);
    assert.equal('ipAddress' in rag[0].metadata, false);

    const ctrl = new AdminSettingsSupportQueryController({
      listTickets: async () => ({
        success: true, statusCode: 200, message: 'OK', requestId: TICKET_ID,
        meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        data: [{ id: TICKET_ID, subject: 'Scanner', contactEmail: 'x@y.z' }],
      }),
      getTicket: async () => ({
        success: true, statusCode: 200, message: 'OK', requestId: TICKET_ID,
        data: { id: TICKET_ID, subject: 'Scanner', ipAddress: '1.2.3.4' },
      }),
    } as unknown as AdminSettingsSupportService);

    const listEnv = (await ctrl.listTickets(LIB_ID, undefined, { format: 'rag' })) as { success: boolean; format: string; meta: { total: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(listEnv.success, true);
    assert.equal(listEnv.format, 'rag');
    assert.equal(listEnv.meta.total, 1);
    assert.equal('contactEmail' in listEnv.data[0].metadata, false);

    const detailEnv = (await ctrl.getTicket(LIB_ID, undefined, TICKET_ID, { format: 'rag' })) as { success: boolean; format: string; data: { metadata: Record<string, unknown> } };
    assert.equal(detailEnv.success, true);
    assert.equal(detailEnv.format, 'rag');
    assert.equal('ipAddress' in detailEnv.data.metadata, false);
  });

  it('listTickets and getTicket enforce UUID/pagination validation and not-found', async () => {
    const readRepo = { listByLibraryId: async () => ({ items: [], total: 0 }), findById: async () => null } as unknown as AdminSettingsSupportReadRepository;
    const service = new AdminSettingsSupportService({ isInitialized: true, manager: {} } as unknown as DataSource, readRepo, {} as AdminSettingsSupportWriteRepository);
    await assert.rejects(() => service.listTickets('bad'), AdminSettingsSupportValidationException);
    await assert.rejects(() => service.listTickets(LIB_ID, BRANCH_ID, { page: 0 }), AdminSettingsSupportValidationException);
    const listed = await service.listTickets(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(listed.meta?.total, 0);
    await assert.rejects(() => service.getTicket(LIB_ID, TICKET_ID, BRANCH_ID), AdminSettingsSupportNotFoundException);
  });

  it('createTicket enforces actor, branch check, lowercase priority parity, audit/outbox, and maps PG 23505 to 409', async () => {
    let branchOk = false;
    let audits = 0;
    const events: string[] = [];
    let capturedPriority = '';
    const readRepo = { branchExists: async () => branchOk } as unknown as AdminSettingsSupportReadRepository;
    const writeRepo = {
      createTicket: async (_m: EntityManager, input: Record<string, unknown>) => {
        capturedPriority = String(input.priority);
        return {
          id: TICKET_ID, ...input, ticketCode: 'SUP-A1B2C3', status: 'OPEN', repliesCount: 0,
          superadminTicketId: null, createdAt: new Date().toISOString(),
        };
      },
      writeAuditLog: async () => { audits += 1; },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { events.push(e.eventType); },
    } as unknown as AdminSettingsSupportWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminSettingsSupportService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.createTicket(LIB_ID, { branchId: BRANCH_ID, category: 'bug', subject: 'Sync', description: 'Valid desc' }), AdminSettingsSupportUnauthorizedException);
    await assert.rejects(() => service.createTicket(LIB_ID, { branchId: BRANCH_ID, category: 'bug', subject: '   ', description: 'Valid desc' }, ACTOR), AdminSettingsSupportValidationException);
    await assert.rejects(() => service.createTicket(LIB_ID, { branchId: BRANCH_ID, category: 'bug', subject: 'Sync', description: 'Valid desc' }, ACTOR), AdminSettingsSupportNotFoundException);

    branchOk = true;
    const created = await service.createTicket(LIB_ID, { branchId: BRANCH_ID, category: 'bug', priority: 'critical', subject: 'Sync issue', description: 'Valid description' }, ACTOR);
    assert.equal(created.statusCode, 201);
    assert.equal(capturedPriority, 'CRITICAL');
    assert.equal(audits, 1);
    assert.deepEqual(events, ['ADMIN.SETTINGS_SUPPORT.TICKET_CREATED']);

    const conflictSvc = new AdminSettingsSupportService(
      ds, readRepo, { ...writeRepo, createTicket: async () => { throw { driverError: { code: '23505' } }; } } as unknown as AdminSettingsSupportWriteRepository,
    );
    await assert.rejects(() => conflictSvc.createTicket(LIB_ID, { branchId: BRANCH_ID, category: 'bug', subject: 'Sync issue', description: 'Valid description' }, ACTOR), AdminSettingsSupportIdempotencyConflictException);
  });

  it('repositories emit explicit PG enum casts, SQL announcement status filter, and deterministic tie-breakers', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('INSERT INTO public.admin_support_tickets')) {
          return [{
            id: TICKET_ID, library_id: LIB_ID, branch_id: BRANCH_ID, ticket_code: 'SUP-A1B2C3',
            category: 'bug', subject: 'S', description: 'D', priority: 'URGENT', status: 'OPEN',
            replies_count: 0, superadmin_ticket_id: null, created_at: new Date().toISOString(),
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    const mapper = new AdminSettingsSupportMapper();
    const readRepo = new AdminSettingsSupportReadRepository(mapper);
    const writeRepo = new AdminSettingsSupportWriteRepository(mapper);

    await readRepo.listByLibraryId(manager, LIB_ID);
    await readRepo.listAnnouncements(manager, LIB_ID, 25);
    await writeRepo.createTicket(manager, { libraryId: LIB_ID, branchId: BRANCH_ID, category: 'bug', subject: 'S', description: 'D', priority: 'CRITICAL' });

    assert.ok(sqls.some((s) => s.includes('priority::text AS priority') && s.includes('status::text AS status') && s.includes('ORDER BY created_at DESC, id DESC')));
    assert.ok(
      sqls.some(
        (s) =>
          s.includes("NOT IN ('ARCHIVED', 'DELETED', 'DRAFT', 'EXPIRED')") &&
          s.includes(`delivery_channels`) &&
          s.includes(`target_roles`) &&
          s.includes('SUBSTRING(valid_till FROM 1 FOR 10)::date >=') &&
          s.includes('ORDER BY updated_at DESC, id DESC'),
      ),
    );
    const outboxCalls: Array<{ sql: string; params: unknown[] }> = [];
    const outboxMgr = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('outbox_events')) outboxCalls.push({ sql, params });
        return [];
      },
    } as unknown as EntityManager;
    await writeRepo.writeOutboxEvent(outboxMgr, { eventType: 'ADMIN.SETTINGS_SUPPORT.TICKET_CREATED', aggregateId: TICKET_ID, payload: { libraryId: LIB_ID } });
    assert.equal(outboxCalls.length, 1);
    assert.equal(outboxCalls[0].sql.includes('$6::int'), true);
    assert.equal(outboxCalls[0].params[5], 1);
    assert.ok(sqls.some((s) => s.includes('admin_support_tickets_priority_enum') && s.includes('admin_support_tickets_status_enum')));
  });

  it('filterAdminPublicMessages keeps canonical public roles while stripping internal notes and unknown roles', () => {
    const out = filterAdminPublicMessages([
      { id: '1', sender: 'Support Team', role: 'superadmin', timestamp: '2026-12-29T10:00:00Z', text: 'SA public reply' },
      { id: '2', sender: 'Branch Manager', role: 'manager', timestamp: '2026-12-29T10:01:00Z', text: 'Mgr reply' },
      { id: '3', sender: 'Internal SA', role: 'superadmin', isInternalNote: true, timestamp: '2026-12-29T10:02:00Z', text: 'SECRET' },
      { id: '4', sender: 'Unknown', role: 'intruder', timestamp: '2026-12-29T10:03:00Z', text: 'BAD' },
    ]);
    assert.deepEqual(
      out.map((m) => [m.id, m.role, m.text]),
      [
        ['1', 'superadmin', 'SA public reply'],
        ['2', 'manager', 'Mgr reply'],
      ],
    );
  });
});
