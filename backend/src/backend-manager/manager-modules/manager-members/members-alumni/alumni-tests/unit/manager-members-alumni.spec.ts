// RESPONSIBILITY: Behavioral unit tests for manager-members-alumni (enums, BigInt, RBAC, 409 dup, audit, errors).
// FLOW: npx tsx --test -> service / readRepo / writeRepo / mappers / guards / exceptions

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import { MANAGER_MEMBERS_ALUMNI_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import {
  ManagerMembersAlumniConflictException,
  ManagerMembersAlumniDatabaseUnavailableException,
  ManagerMembersAlumniForbiddenException,
  ManagerMembersAlumniNotFoundException,
  ManagerMembersAlumniTransactionFailedException,
  ManagerMembersAlumniValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';
import { mapManagerMembersAlumniListToRag } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni-rag.mapper.js';
import {
  alumniMinorToSafeNumber,
  ManagerMembersAlumniMapper,
  minorToMajorRoundedBigInt,
  parseSafeAlumniMinor,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni.mapper.js';
import { ManagerMembersAlumniReadRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-read.repository.js';
import { ManagerMembersAlumniRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni.repository.js';
import {
  assertValidAlumniDate,
  normalizeAlumniCurrentStatus,
  normalizeAlumniDepositStatus,
  runAlumniOp,
  sanitizeAlumniText,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni-guard.helper.js';
import { ManagerMembersAlumniService } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni.service.js';
import { MANAGERMEMBERSALUMNI_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-tests/fixtures/manager-members-alumni-8states.fixture.js';
import { createManagerMembersAlumniHarness } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-tests/harness/manager-members-alumni.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const ALUMNI_ID = '44444444-4444-4444-8444-444444444444';
const MEM_ID = '55555555-5555-4555-8555-555555555555';
const SEAT_ID = '66666666-6666-4666-8666-666666666666';
const LOCKER_ID = '77777777-7777-4777-8777-777777777777';
const DEP_ID = '88888888-8888-4888-8888-888888888888';
const ACTOR_ID = '99999999-9999-4999-8999-999999999999';

function sampleRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ALUMNI_ID, branch_id: BR_A, member_id: MEM_ID, name: 'Ananya', phone: '9876543210',
    left_date: '2026-12-20', duration_label: '12 Months', exam_name: 'UPSC',
    current_status: 'CLEARED_EXAM', designation: 'IAS', testimonial: 'Great',
    deposit_settlement_status: 'REFUNDED', deposit_amount_minor_text: '50000', currency: 'INR', ...overrides,
  };
}

function makeDs(handler: (sql: string, params?: unknown[]) => unknown) {
  const manager = { query: async (sql: string, params?: unknown[]) => handler(sql, params) } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(fn: (em: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
}

describe('ManagerMembersAlumni behavioral suite', () => {
  it('supports 8 states, enum normalization, calendar dates, BigInt rounding, and dotted exceptions', () => {
    assert.equal(Object.keys(MANAGERMEMBERSALUMNI_8_STATES).length, 8);
    assert.equal(normalizeAlumniCurrentStatus('cleared exam'), 'CLEARED_EXAM');
    assert.equal(normalizeAlumniDepositStatus('settled'), 'SETTLED');
    assert.throws(() => assertValidAlumniDate('2026-02-30', 'leftDate'), ManagerMembersAlumniValidationException);
    assert.equal(sanitizeAlumniText('<b>OK\u0000</b>', 20), 'OK');
    assert.equal(minorToMajorRoundedBigInt('50050'), 501);
    assert.throws(() => parseSafeAlumniMinor('12.3', 'dep'), ManagerMembersAlumniValidationException);
    assert.throws(() => alumniMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'dep'), ManagerMembersAlumniValidationException);

    assert.equal(new ManagerMembersAlumniValidationException().errorCode, 'MANAGER.ALUMNI.VALIDATION_FAILED');
    assert.equal(new ManagerMembersAlumniForbiddenException().getStatus(), 403);
    assert.equal(new ManagerMembersAlumniConflictException().getStatus(), 409);
    assert.equal(new ManagerMembersAlumniNotFoundException().getStatus(), 404);
    assert.equal(new ManagerMembersAlumniDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerMembersAlumniTransactionFailedException().getStatus(), 500);
  });

  it('strips all PII in envelope RAG projection and propagates empty meta & 503/500 errors', async () => {
    const rag = mapManagerMembersAlumniListToRag({
      success: true,
      data: [{ ...ManagerMembersAlumniMapper.toDomain(sampleRow()), email: 'a@b.com', libraryId: LIB_ID, token: 'sec' }],
      meta: createManagerMembersAlumniHarness().buildMeta(1, 1, 25),
    }) as { format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 1);
    for (const k of ['name', 'phone', 'email', 'libraryId', 'token']) assert.equal(k in rag.data[0].metadata, false);

    const readRepo = new ManagerMembersAlumniReadRepository();
    const repo = new ManagerMembersAlumniRepository(readRepo);
    const svcEmpty = new ManagerMembersAlumniService(makeDs((sql) => (sql.includes('FROM public.branches') ? [{ ok: 1 }] : sql.includes('COUNT(*)') ? [{ total: 0 }] : [])), readRepo, repo);
    assert.equal((await svcEmpty.listAlumni(LIB_ID, { page: 1, limit: 25, branchId: BR_A }, { actorBranchId: BR_A })).meta?.totalPages, 0);
    await assert.rejects(() => svcEmpty.listAlumni(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A }), ManagerMembersAlumniForbiddenException);
    await assert.rejects(() => new ManagerMembersAlumniService(undefined, readRepo, repo).listAlumni(LIB_ID, {}), ManagerMembersAlumniDatabaseUnavailableException);
    await assert.rejects(() => new ManagerMembersAlumniService(makeDs(() => { throw new Error('pg'); }), readRepo, repo).listAlumni(LIB_ID, {}), ManagerMembersAlumniTransactionFailedException);
  });

  it('archives member atomically releasing seat, locker, deposit, member (revision+1) with registered events', async () => {
    const readRepo = new ManagerMembersAlumniReadRepository();
    const repo = new ManagerMembersAlumniRepository(readRepo);
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const ds = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
        return [{ id: MEM_ID, branch_id: BR_A, seat_id: SEAT_ID, locker_id: LOCKER_ID, currency: 'INR', status: 'ACTIVE' }];
      }
      if (sql.includes('FROM public.admin_members') && sql.includes('seat_id =')) return [];
      if (sql.includes('FROM public.manager_fines')) return [];
      if (sql.includes('SELECT id FROM public.manager_alumni_records')) return [];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('FROM public.admin_staff') && sql.includes('AS display_name')) return [{ display_name: 'Priya Sharma' }];
      if (sql.includes('FROM public.ledger_entries') && sql.includes('posted_forfeit')) return [{ pf: '0', pl: '0' }];
      if (sql.includes('UPDATE public.admin_security_deposits')) return [[{ id: DEP_ID, dep_text: '50000', ded_text: '10000', currency: 'INR' }], 1];
      if (sql.includes('SELECT account_id FROM public.ledger_entries')) return [{ account_id: 'UPI_CLEARING' }];
      return [sampleRow()];
    });
    const out = await repo.archiveMemberAsAlumni(ds.manager, LIB_ID, {
      memberId: MEM_ID, leftDate: '2026-12-20', duration: '12 Months', exam: 'UPSC',
      currentStatus: 'CLEARED_EXAM', designation: 'IAS', testimonial: 'Great',
      depositSettlementStatus: 'REFUNDED', depositAmountMinor: 100,
    }, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    assert.equal(out.currentStatus, 'CLEARED_EXAM');
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_seats') && /revision = (?:s\.)?revision \+ 1/.test(q.sql)));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.manager_seat_allocation_history') && q.sql.includes('>= occupied_from') && q.sql.includes('duration_days = CASE')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_lockers') && q.sql.includes('allotted_member_id = $4::uuid')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.manager_member_subscriptions') && q.sql.includes("status = 'EXPIRED'")));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.manager_payment_promises') && q.sql.includes("'BROKEN'::public.manager_payment_promises_status_enum") && !q.sql.includes('CANCELLED')));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.manager_member_trust_scores')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_members') && q.sql.includes('revision = revision + 1')));
    const refundIns = queries.find((q) => q.sql.includes('INSERT INTO public.admin_refunds'));
    assert.ok(refundIns, 'Expected canonical admin_refunds row');
    assert.equal(refundIns?.params?.[11], 'UPI');
    assert.equal(refundIns?.params?.[8], '40000');
    assert.equal(refundIns?.params?.[12], 'Priya Sharma');
    assert.ok(queries.some((q) => q.sql.includes('FROM public.manager_fines') && q.sql.includes('currency = $4')));
    const alumniIns = queries.find((q) => q.sql.includes('INSERT INTO public.manager_alumni_records'));
    assert.equal(alumniIns?.params?.[11], '50000');
    const ledgerRows = queries.filter((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(ledgerRows.length, 3);
    assert.equal(ledgerRows[1]?.params?.[8], 'UPI_CLEARING');
    for (const entry of ledgerRows) {
      assert.match(entry.sql, /branch_id,\s*source_type,\s*source_id,\s*entry_date/);
      assert.match(entry.sql, /'SECURITY_DEPOSIT'/);
      assert.equal(entry.params?.[5], BR_A);
      assert.equal(entry.params?.[6], DEP_ID);
      assert.equal(entry.params?.[7], '2026-12-20');
    }
    const outboxRows = queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.deepEqual(
      outboxRows.map((q) => q.params?.[2]),
      [MANAGER_MEMBERS_ALUMNI_EVENTS.MEMBER_UPDATED, MANAGER_MEMBERS_ALUMNI_EVENTS.DEPOSIT_SETTLED, MANAGER_MEMBERS_ALUMNI_EVENTS.LOCKER_UPDATED],
    );
    assert.equal(outboxRows[1]?.params?.[3], DEP_ID);

    const svcSum = new ManagerMembersAlumniService(makeDs((sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('exam_total_count')) return [{ total: 20, exam_total_count: 16, cleared_count: 12, officers_count: 10, total_tenure_months: '300' }];
      return [sampleRow()];
    }), readRepo, repo);
    const sumMeta = (await svcSum.listAlumni(LIB_ID, { page: 1, limit: 10, branchId: BR_A }, { actorBranchId: BR_A })).meta as { total?: number; summary?: { totalCount: number; successRatePct: number | null; officersPct: number; avgTenureMonths: number } };
    assert.equal(sumMeta.total, 20);
    assert.equal(sumMeta.summary?.successRatePct, 75);
    assert.equal(sumMeta.summary?.officersPct, 50);
    assert.equal(sumMeta.summary?.avgTenureMonths, 15);

    const dsBlocked = makeDs(() => [{ id: MEM_ID, branch_id: BR_A, seat_id: null, locker_id: null, currency: 'INR', status: 'BLOCKED' }]);
    await assert.rejects(() => repo.archiveMemberAsAlumni(dsBlocked.manager, LIB_ID, {
      memberId: MEM_ID, leftDate: '2026-12-20', duration: '6m', exam: 'SSC',
      currentStatus: 'OTHER', designation: null, testimonial: null, depositSettlementStatus: 'NONE', depositAmountMinor: 0,
    }, { actorBranchId: BR_A }), ManagerMembersAlumniConflictException);

    const activeQueries: string[] = [];
    const dsActive = makeDs((sql) => { activeQueries.push(sql); return [{ id: MEM_ID, memberCode: 'M-1', name: 'Asha', phone: '9876543210', department: 'UPSC', status: 'ACTIVE', seat: 'S-1', currency: 'INR', heldDepositMinorText: '50075' }]; });
    const activeList = await readRepo.listActiveMembers(dsActive.manager, LIB_ID, BR_A, { search: 'Asha', page: 1, limit: 50 });
    assert.equal(activeList[0]?.heldDepositMinor, 50075);
    assert.equal(activeList[0]?.securityDeposit, 500.75);
    assert.ok(activeQueries[0]?.includes('d.currency = m.currency') && activeQueries[0]?.includes('f.currency = m.currency'));
  });

  it('rejects duplicate alumni archival (409) and cross-branch archive/delete (403)', async () => {
    const readRepo = new ManagerMembersAlumniReadRepository();
    const repo = new ManagerMembersAlumniRepository(readRepo);
    const input = {
      memberId: MEM_ID, leftDate: '2026-12-20', duration: '6m', exam: 'SSC',
      currentStatus: 'EMPLOYED' as const, designation: null, testimonial: null,
      depositSettlementStatus: 'NONE' as const, depositAmountMinor: 0,
    };
    const dsDup = makeDs((sql) => {
      if (sql.includes('FROM public.admin_members')) return [{ id: MEM_ID, branch_id: BR_A, seat_id: null, locker_id: null, currency: 'INR', status: 'ACTIVE' }];
      return [{ id: ALUMNI_ID }];
    });
    await assert.rejects(() => repo.archiveMemberAsAlumni(dsDup.manager, LIB_ID, input, { actorBranchId: BR_A }), ManagerMembersAlumniConflictException);
    const dsCross = makeDs(() => [{ id: MEM_ID, branch_id: BR_B, seat_id: null, locker_id: null, currency: 'INR', status: 'ACTIVE' }]);
    await assert.rejects(() => repo.archiveMemberAsAlumni(dsCross.manager, LIB_ID, input, { actorBranchId: BR_A }), ManagerMembersAlumniForbiddenException);
    const dsDelCross = makeDs(() => [{ id: ALUMNI_ID, branch_id: BR_B, member_id: MEM_ID }]);
    await assert.rejects(() => repo.deleteAlumniRecord(dsDelCross.manager, LIB_ID, ALUMNI_ID, { actorBranchId: BR_A }), ManagerMembersAlumniForbiddenException);

    await assert.rejects(() => runAlumniOp(async () => { throw Object.assign(new Error('dup'), { driverError: { code: '23505' } }); }), ManagerMembersAlumniConflictException);
    await assert.rejects(() => runAlumniOp(async () => { throw Object.assign(new Error('bad uuid'), { code: '22P02' }); }), ManagerMembersAlumniValidationException);
    await assert.rejects(() => runAlumniOp(async () => { throw new Error('boom'); }), ManagerMembersAlumniTransactionFailedException);
  });
});
