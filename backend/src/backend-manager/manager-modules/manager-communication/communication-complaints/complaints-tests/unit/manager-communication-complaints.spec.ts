// RESPONSIBILITY: Behavioral unit tests covering 8 states, PG enum aliases, subject width, anonymous privacy masking, branch isolation, audit/outbox, and RAG PII stripping.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_COMPLAINTS_EVENTS, ManagerComplaintDbPriority, ManagerComplaintDbStatus } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import { ManagerCommunicationComplaintsCommandController } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-controllers/manager-communication-complaints-command.controller.js';
import { ManagerCommunicationComplaintsQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-controllers/manager-communication-complaints-query.controller.js';
import { CreateManagerComplaintDto, ManagerComplaintsQueryDto, ResolveManagerComplaintDto } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import {
  ManagerCommunicationComplaintsConflictException,
  ManagerCommunicationComplaintsDatabaseUnavailableException,
  ManagerCommunicationComplaintsForbiddenException,
  ManagerCommunicationComplaintsNotFoundException,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-exceptions/manager-communication-complaints.exceptions.js';
import { mapManagerCommunicationComplaintsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-mappers/manager-communication-complaints-rag.mapper.js';
import { ManagerCommunicationComplaintsReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-read.repository.js';
import { ManagerCommunicationComplaintsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints.repository.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';
import { MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/fixtures/manager-communication-complaints-8states.fixture.js';
import { createManagerCommunicationComplaintsHarness } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/harness/manager-communication-complaints.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const COMP_ID = '66666666-6666-4666-8666-666666666666';

function makeService(em: EntityManager): ManagerCommunicationComplaintsService {
  const ds = {
    isInitialized: true,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>): Promise<T> => fn(em),
  } as unknown as DataSource;
  const readRepo = new ManagerCommunicationComplaintsReadRepository();
  return new ManagerCommunicationComplaintsService(ds, readRepo, new ManagerCommunicationComplaintsRepository(readRepo));
}

function mockComplaintRow(overrides: Record<string, unknown> = {}) {
  return {
    id: COMP_ID,
    branchId: BRANCH_ID,
    memberId: MEMBER_ID,
    studentName: 'Aarav',
    smartId: 'LIB-101',
    anonymous: false,
    subject: 'AC not cooling',
    description: 'Hall A AC issue',
    status: 'OPEN',
    priority: 'MEDIUM',
    category: 'General',
    isEscalatedToHq: false,
    seatNumber: 'A-1',
    studentPhone: '9876543210',
    resolvedBy: null,
    resolvedDate: null,
    resolvedNote: null,
    createdAt: '2026-12-21T00:00:00Z',
    ...overrides,
  };
}

describe('ManagerCommunicationComplaints behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and strips studentPhone/libraryId in RAG', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES).length, 8);
    assert.equal(createManagerCommunicationComplaintsHarness().buildMeta(50, 2, 25).totalPages, 2);
    const rag = mapManagerCommunicationComplaintsListToRag([
      { ...mockComplaintRow(), libraryId: LIB_ID },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-communication-complaints');
    assert.equal('studentPhone' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
    assert.equal('seatNumber' in rag[0].metadata, false);
    assert.equal('memberId' in rag[0].metadata, false);
    assert.equal('branchId' in rag[0].metadata, false);
  });

  it('enforces subject<=160, priority enum normalization, HTML sanitize, and status normalization', async () => {
    const bad = plainToInstance(CreateManagerComplaintDto, { subject: 'S'.repeat(161), description: 'desc' });
    assert.equal((await validate(bad)).length, 1);

    const good = plainToInstance(CreateManagerComplaintDto, { subject: '<b>Noisy</b>', description: 'Fix', priority: 'normal' });
    assert.equal(good.subject, 'Noisy');
    assert.equal(good.priority, 'NORMAL');
    assert.equal((await validate(good)).length, 0);

    const q = plainToInstance(ManagerComplaintsQueryDto, { status: 'escalated', format: 'rag' });
    assert.equal(q.status, 'ESCALATED');
    assert.equal((await validate(q)).length, 0);

    const r = plainToInstance(ResolveManagerComplaintDto, { status: 'resolved', resolvedNote: '<i>Done</i>' });
    assert.equal(r.resolvedNote, 'Done');
    assert.equal((await validate(r)).length, 0);
  });

  it('masks anonymous memberId/name/phone, filters ESCALATED via is_escalated_to_hq, rejects branch spoof, and fails closed', async () => {
    const sqls: string[] = [];
    const em = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        return [mockComplaintRow({ anonymous: true })];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerCommunicationComplaintsQueryController(makeService(em));
    const res = (await qCtrl.listComplaints(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { status: 'ESCALATED', page: 1, limit: 20 },
    )) as { data: Array<{ memberId: string | null; studentName: string | null; studentPhone: string | null }> };
    assert.equal(res.data[0].memberId, null);
    assert.equal(res.data[0].studentName, 'Anonymous');
    assert.equal(res.data[0].studentPhone, null);
    assert.match(sqls[1], /c\.is_escalated_to_hq = true/);
    assert.match(sqls[1], /CASE WHEN c\.anonymous THEN NULL ELSE c\.seat_number END AS "seatNumber"/);
    assert.match(sqls[1], /m\.branch_id = c\.branch_id/);

    const emNamed = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        return [mockComplaintRow({ anonymous: false, studentPhone: '9876543210' })];
      },
    } as unknown as EntityManager;
    const namedList = (await new ManagerCommunicationComplaintsQueryController(makeService(emNamed)).listComplaints(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { page: 1, limit: 20 },
    )) as { data: Array<{ studentPhone: string | null }> };
    assert.equal(namedList.data[0].studentPhone, '••••••3210');

    const contactRes = await new ManagerCommunicationComplaintsQueryController(makeService(emNamed)).getComplaintContact(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      COMP_ID,
    );
    assert.equal(contactRes.data.studentPhone, '9876543210');

    const optSqls: string[] = [];
    const emOpt = { query: async (sql: string) => { optSqls.push(sql); return []; } } as unknown as EntityManager;
    await qCtrl.listMemberOptions.call(
      new ManagerCommunicationComplaintsQueryController(makeService(emOpt)),
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { search: 'Aarav', limit: 25 },
    );
    assert.match(optSqls[0], /REGEXP_REPLACE\(m\.phone/);
    assert.match(optSqls[0], /ESCAPE '\\'/);

    await assert.rejects(
      () => makeService(em).listComplaints(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerCommunicationComplaintsForbiddenException,
    );
    await assert.rejects(
      () => new ManagerCommunicationComplaintsService(undefined, new ManagerCommunicationComplaintsReadRepository(), new ManagerCommunicationComplaintsRepository(new ManagerCommunicationComplaintsReadRepository())).listComplaints(LIB_ID, {}),
      ManagerCommunicationComplaintsDatabaseUnavailableException,
    );
  });

  it('creates anonymous complaint with MEDIUM enum cast & redacted outbox, and resolves ESCALATED -> IN_PROGRESS with verified actorId', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ found: 1 }];
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: COMP_ID, branch_id: BRANCH_ID, status: 'OPEN', anonymous: true }];
        if (sql.includes('FROM public.admin_complaints c')) return [mockComplaintRow({ anonymous: true, status: 'IN_PROGRESS', isEscalatedToHq: true })];
        return [];
      },
    } as unknown as EntityManager;
    const cmd = new ManagerCommunicationComplaintsCommandController(makeService(em));

    const created = await cmd.createComplaint(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { anonymous: true, subject: 'Noise', description: 'Too loud', priority: 'NORMAL' },
    );
    assert.equal(created.statusCode, HttpStatus.CREATED);
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.admin_complaints'));
    assert.match(ins?.sql ?? '', /::public\.admin_complaints_priority_enum/);
    assert.equal(ins?.params[8], ManagerComplaintDbPriority.MEDIUM);
    assert.equal(ins?.params[10], null); // anonymous seatNumber stripped
    assert.equal(ins?.params[11], null); // anonymous phone stripped

    await assert.rejects(
      () => makeService({ query: async () => [] } as unknown as EntityManager).createComplaint(
        LIB_ID,
        { subject: 'Missing branch', description: 'No branch or member' },
        { actorId: ACTOR_ID },
      ),
      /Valid branchId UUID/,
    );

    const outboxSub = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outboxSub?.params[2], MANAGER_COMPLAINTS_EVENTS.SUBMITTED);
    assert.equal(String(outboxSub?.params[4]).includes(MEMBER_ID), false);
    const subEnv = JSON.parse(String(outboxSub?.params[4] ?? '{}')) as Record<string, unknown>;
    assert.equal(subEnv.actorId, ACTOR_ID);
    const auditSub = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.equal(auditSub?.params[3], MANAGER_COMPLAINTS_EVENTS.SUBMITTED);

    await cmd.resolveComplaint(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      COMP_ID,
      { status: 'ESCALATED', resolvedNote: 'Forwarded to HQ' },
    );
    const upd = calls.find((c) => c.sql.includes('UPDATE public.admin_complaints'));
    assert.match(upd?.sql ?? '', /::public\.admin_complaints_status_enum/);
    assert.match(upd?.sql ?? '', /revision = revision \+ 1/);
    assert.equal(upd?.params[2], ManagerComplaintDbStatus.IN_PROGRESS);
    assert.equal(upd?.params[5], true);
    assert.equal(upd?.params[6], ACTOR_ID);

    await assert.rejects(
      () => makeService({ query: async (sql: string) => (sql.includes('businessDate') ? [{ businessDate: '2026-12-21' }] : []) } as unknown as EntityManager).resolveComplaint(LIB_ID, COMP_ID, { status: 'RESOLVED' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerCommunicationComplaintsNotFoundException,
    );

    await assert.rejects(
      () => makeService({
        query: async (sql: string) => {
          if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
          if (sql.includes('FOR UPDATE')) return [{ id: COMP_ID, branch_id: BRANCH_ID, status: 'RESOLVED', anonymous: false }];
          return [];
        },
      } as unknown as EntityManager).resolveComplaint(LIB_ID, COMP_ID, { status: 'RESOLVED', resolvedNote: 'overwrite' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerCommunicationComplaintsConflictException,
    );

    await assert.rejects(
      () => makeService({
        query: async (sql: string) => {
          if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
          if (sql.includes('FOR UPDATE')) return [{ id: COMP_ID, branch_id: BRANCH_ID, status: 'IN_PROGRESS', is_escalated_to_hq: true, revision: 2, anonymous: false }];
          return [];
        },
      } as unknown as EntityManager).resolveComplaint(LIB_ID, COMP_ID, { status: 'OPEN' }, { actorId: ACTOR_ID, branchId: BRANCH_ID, roles: ['MANAGER'] }),
      ManagerCommunicationComplaintsForbiddenException,
    );

    await assert.rejects(
      () => makeService({
        query: async (sql: string) => {
          if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
          if (sql.includes('FOR UPDATE')) return [{ id: COMP_ID, branch_id: BRANCH_ID, status: 'OPEN', is_escalated_to_hq: false, revision: 3, anonymous: false }];
          return [];
        },
      } as unknown as EntityManager).resolveComplaint(LIB_ID, COMP_ID, { status: 'IN_PROGRESS', expectedRevision: 1 }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerCommunicationComplaintsConflictException,
    );

    const notifyCalls: Array<{ sql: string; params: unknown[] }> = [];
    await makeService({
      query: async (sql: string, params: unknown[] = []) => {
        notifyCalls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: COMP_ID, branch_id: BRANCH_ID, status: 'OPEN', is_escalated_to_hq: false, revision: 0, anonymous: false }];
        if (sql.includes('FROM public.admin_complaints c')) return [mockComplaintRow({ status: 'RESOLVED', anonymous: false })];
        return [];
      },
    } as unknown as EntityManager).resolveComplaint(LIB_ID, COMP_ID, { status: 'RESOLVED', notifyStudent: true, expectedRevision: 0 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const notifyOutbox = notifyCalls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(String(notifyOutbox?.params[4]).includes('notifyWhatsAppRequested'), true);

    const reopenSqls: string[] = [];
    await makeService({
      query: async (sql: string) => {
        reopenSqls.push(sql);
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: COMP_ID, branch_id: BRANCH_ID, status: 'RESOLVED', anonymous: false }];
        if (sql.includes('FROM public.admin_complaints c')) return [mockComplaintRow({ status: 'OPEN', resolvedNote: null, resolvedBy: null, resolvedDate: null })];
        return [];
      },
    } as unknown as EntityManager).resolveComplaint(LIB_ID, COMP_ID, { status: 'OPEN' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const reopenUpd = reopenSqls.find((s) => s.includes('UPDATE public.admin_complaints')) ?? '';
    assert.match(reopenUpd, /WHEN \$9::text = 'RESOLVED' THEN NULL/);
    assert.match(reopenUpd, /resolved_by = CASE WHEN \$3::text = 'RESOLVED' THEN \$7 ELSE NULL END/);
  });

  it('supports additive search (privacy-safe for anonymous), category filter, and GET /kpis', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('urgentOpenCount')) {
          return [{ totalCount: 5, openCount: 2, inProgressCount: 1, resolvedCount: 2, escalatedCount: 1, urgentOpenCount: 1 }];
        }
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        return [mockComplaintRow({ category: 'HVAC' })];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerCommunicationComplaintsQueryController(makeService(em));

    const kpis = await qCtrl.getKpis(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      {},
    );
    assert.equal(kpis.data.totalCount, 5);
    assert.equal(kpis.data.openCount, 2);
    assert.equal(kpis.data.urgentOpenCount, 1);

    await qCtrl.listComplaints(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { category: 'HVAC', search: '50%_ac', page: 1, limit: 20 },
    );
    const listCall = calls.find((c) => c.sql.includes('ORDER BY c.created_at DESC'));
    assert.match(listCall?.sql ?? '', /LOWER\(COALESCE\(c\.category, ''\)\) = LOWER\(/);
    assert.match(listCall?.sql ?? '', /c\.anonymous = false AND \(/);
    assert.equal(listCall?.params.includes('HVAC'), true);
    assert.equal(listCall?.params.includes('%50\\%\\_ac%'), true);
  });
});
