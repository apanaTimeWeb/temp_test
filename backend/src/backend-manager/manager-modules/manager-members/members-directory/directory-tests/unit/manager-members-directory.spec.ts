// RESPONSIBILITY: Behavioral unit tests for manager-members-directory (ON_LEAVE, RBAC, seat 409, CSV, RAG, audit).
// FLOW: npx tsx --test -> service / readRepo / writeRepo / profile.helper / mappers / guards / exceptions

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import { MANAGER_MEMBERS_DIRECTORY_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import {
  ManagerMembersDirectoryConflictException,
  ManagerMembersDirectoryDatabaseUnavailableException,
  ManagerMembersDirectoryForbiddenException,
  ManagerMembersDirectoryNotFoundException,
  ManagerMembersDirectoryTransactionFailedException,
  ManagerMembersDirectoryValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';
import { mapManagerMembersDirectoryListToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper.js';
import {
  ManagerMembersDirectoryMapper,
  parseSafeDirectoryMinor,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory.mapper.js';
import { ManagerMembersDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository.js';
import { ManagerMembersDirectoryRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory.repository.js';
import {
  assertValidDirDate,
  escapeDirCsvCell,
  normalizeDirStatus,
  sanitizeDirText,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-guard.helper.js';
import { ManagerMembersDirectoryService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory.service.js';
import { MANAGERMEMBERSDIRECTORY_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/fixtures/manager-members-directory-8states.fixture.js';
import { createManagerMembersDirectoryHarness } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/harness/manager-members-directory.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const MEM_ID = '44444444-4444-4444-8444-444444444444';
const SEAT_OLD = '55555555-5555-4555-8555-555555555555';
const SEAT_NEW = '66666666-6666-4666-8666-666666666666';
const ACTOR_ID = '77777777-7777-4777-8777-777777777777';

function sampleRow(overrides: Record<string, unknown> = {}) {
  return {
    id: MEM_ID, branch_id: BR_A, member_code: 'SM-5', name: 'Meera', phone: '9999999999',
    email: 'm@example.com', category: 'General', plan_name: 'Gold', status: 'ACTIVE',
    join_date: '2026-01-01', expiry_date: '2026-12-31', seat_code: 'A-1', shift_name: 'Morning',
    locker_code: 'L-1', address: '12 St', dob: '2000-05-10', gender: 'F', department: 'UPSC',
    parent_phone: '8888888888', parent_email: 'p@example.com', referral_points: 10,
    referred_by_name: 'Asha', documents: [], ...overrides,
  };
}

function makeDs(handler: (sql: string, params?: unknown[]) => unknown) {
  const manager = { query: async (sql: string, params?: unknown[]) => handler(sql, params) } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(fn: (em: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
}

describe('ManagerMembersDirectory behavioral suite', () => {
  it('maps ON_LEAVE to SUSPENDED, enforces dates/BigInt/CSV/sanitize, and dotted exceptions', () => {
    assert.equal(Object.keys(MANAGERMEMBERSDIRECTORY_8_STATES).length, 8);
    assert.equal(normalizeDirStatus('ON_LEAVE'), 'SUSPENDED');
    assert.equal(normalizeDirStatus('ALL'), undefined);
    assert.throws(() => normalizeDirStatus('GHOST'), ManagerMembersDirectoryValidationException);
    assert.throws(() => assertValidDirDate('2026-02-31', 'dob'), ManagerMembersDirectoryValidationException);
    assert.equal(sanitizeDirText('<b>Meera\u0000</b>', 20), 'Meera');
    assert.equal(escapeDirCsvCell('=CMD()'), `"'=CMD()"`);
    assert.equal(escapeDirCsvCell('  =CMD()'), `"'  =CMD()"`);
    assert.equal(escapeDirCsvCell('\uFEFF+1'), `"'\uFEFF+1"`);
    assert.equal(parseSafeDirectoryMinor('125000', 'priceMinor'), 125000);
    assert.throws(() => parseSafeDirectoryMinor('12.5', 'priceMinor'), ManagerMembersDirectoryValidationException);
    assert.equal(new ManagerMembersDirectoryValidationException().errorCode, 'MANAGER.MEMBERS_DIR.VALIDATION_FAILED');
    assert.equal(new ManagerMembersDirectoryForbiddenException().getStatus(), 403);
    assert.equal(new ManagerMembersDirectoryConflictException().getStatus(), 409);
    assert.equal(new ManagerMembersDirectoryNotFoundException().getStatus(), 404);
    assert.equal(new ManagerMembersDirectoryDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerMembersDirectoryTransactionFailedException().getStatus(), 500);
  });

  it('strips all PII in envelope RAG, exports tenant CSV, and propagates empty meta & 503/500', async () => {
    const rag = mapManagerMembersDirectoryListToRag({
      success: true,
      data: [{ ...ManagerMembersDirectoryMapper.toDomain(sampleRow()), libraryId: LIB_ID, token: 'sec' }],
      meta: createManagerMembersDirectoryHarness().buildMeta(1, 1, 25),
    }) as { format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 1);
    for (const k of ['email', 'phone', 'name', 'smartId', 'address', 'dob', 'guardian', 'emergencyContact', 'referredBy', 'documents', 'libraryId', 'token']) {
      assert.equal(k in rag.data[0].metadata, false);
    }

    const readRepo = new ManagerMembersDirectoryReadRepository();
    const repo = new ManagerMembersDirectoryRepository(readRepo);
    const svcEmpty = new ManagerMembersDirectoryService(makeDs((sql) => (sql.includes('FROM public.branches') ? [{ ok: 1 }] : sql.includes('COUNT(*)') ? [{ total: 0 }] : [])), readRepo, repo);
    assert.equal((await svcEmpty.listMembers(LIB_ID, { status: 'ON_LEAVE', branchId: BR_A }, { actorBranchId: BR_A })).meta?.totalPages, 0);
    await assert.rejects(() => svcEmpty.listMembers(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A }), ManagerMembersDirectoryForbiddenException);

    const dsCsv = makeDs((sql) => (sql.includes('FROM public.libraries') ? [{ businessDate: '2026-12-21' }] : sql.includes('COUNT(*)') ? [{ total: 1 }] : [sampleRow({ name: '=SUM(1)' })]));
    const csv = await new ManagerMembersDirectoryService(dsCsv, readRepo, repo).exportCsv(LIB_ID, {}, {});
    assert.equal(csv.data.filename, 'manager-members-2026-12-21.csv');
    assert.match(csv.data.csv, /"'=SUM\(1\)"/);

    const svcSummary = new ManagerMembersDirectoryService(makeDs((sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('all_count')) return [{ all_count: 42, active_count: 30, expired_count: 8, suspended_count: 4 }];
      if (sql.includes('COUNT(*)')) return [{ total: 30 }];
      return [sampleRow()];
    }), readRepo, repo);
    const sumMeta = (await svcSummary.listMembers(LIB_ID, { status: 'ACTIVE', page: 1, limit: 10, branchId: BR_A }, { actorBranchId: BR_A })).meta as { total?: number; summary?: { totalCount: number; activeCount: number; expiredCount: number; suspendedCount: number } };
    assert.equal(sumMeta.total, 30);
    assert.deepEqual(sumMeta.summary, { totalCount: 42, activeCount: 30, expiredCount: 8, suspendedCount: 4 });

    await assert.rejects(() => new ManagerMembersDirectoryService(undefined, readRepo, repo).listMembers(LIB_ID, {}), ManagerMembersDirectoryDatabaseUnavailableException);
    await assert.rejects(() => new ManagerMembersDirectoryService(makeDs(() => { throw new Error('pg'); }), readRepo, repo).listMembers(LIB_ID, {}), ManagerMembersDirectoryTransactionFailedException);
  });

  it('updates status & profile with branch-scoped seat conflict (409), revision+1, and registered events', async () => {
    const readRepo = new ManagerMembersDirectoryReadRepository();
    const repo = new ManagerMembersDirectoryRepository(readRepo);
    const queries: Array<{ sql: string; params?: unknown[] }> = [];

    const dsSwap = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
        return [{ id: MEM_ID, branch_id: BR_A, seat_id: SEAT_OLD, locker_id: null, currency: 'INR', status: 'ACTIVE' }];
      }
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_NEW, status: 'FREE' }];
      return [sampleRow({ seat_code: 'A-2' })];
    });
    await repo.updateMemberProfile(dsSwap.manager, LIB_ID, MEM_ID, { seat: 'A-2' }, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    assert.ok(queries.some((q) => q.sql.includes('FROM public.admin_seats') && q.sql.includes('branch_id = $2::uuid')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_members') && q.sql.includes('revision = revision + 1')));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params?.[2] === MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED));

    const dsBusy = makeDs((sql) => {
      if (sql.includes('FROM public.admin_members')) return [{ id: MEM_ID, branch_id: BR_A, seat_id: SEAT_OLD, locker_id: null, currency: 'INR', status: 'ACTIVE' }];
      return [{ id: SEAT_NEW, status: 'OCCUPIED' }];
    });
    await assert.rejects(() => repo.updateMemberProfile(dsBusy.manager, LIB_ID, MEM_ID, { seat: 'A-2' }, { actorBranchId: BR_A }), ManagerMembersDirectoryConflictException);
    const dsCross = makeDs(() => [{ id: MEM_ID, branch_id: BR_B, seat_id: null, locker_id: null, currency: 'INR', status: 'ACTIVE' }]);
    await assert.rejects(() => repo.updateMemberStatus(dsCross.manager, LIB_ID, MEM_ID, { status: 'SUSPENDED', expiryDate: null, releaseSeat: false }, { actorBranchId: BR_A }), ManagerMembersDirectoryForbiddenException);

    // Regression: TypeORM returns [rows, affectedCount] tuple for UPDATE ... RETURNING.
    const depId = '88888888-8888-4888-8888-888888888888';
    const gradQueries: Array<{ sql: string; params?: unknown[] }> = [];
    const dsGrad = makeDs((sql, params) => {
      gradQueries.push({ sql, params });
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
        return [{ id: MEM_ID, branch_id: BR_A, seat_id: null, shift_id: null, locker_id: null, currency: 'INR', status: 'ACTIVE', due_fee_minor: '0' }];
      }
      if (sql.includes('FROM public.manager_alumni_records')) return [];
      if (sql.includes('FROM public.manager_fines')) return [{ unpaid_fine_minor: '0' }];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('FROM public.admin_staff') && sql.includes('AS display_name')) return [{ display_name: 'Priya Sharma' }];
      if (sql.includes('FROM public.ledger_entries') && sql.includes('SECURITY_DEPOSIT_LIABILITY')) return [{ pf: '0', pl: '0' }];
      if (sql.includes('UPDATE public.admin_security_deposits')) return [[{ id: depId, dep_text: '50000', ded_text: '10000', currency: 'INR' }], 1];
      if (sql.includes('SELECT account_id FROM public.ledger_entries')) return [{ account_id: 'UPI_CLEARING' }];
      return [sampleRow({ status: 'EXPIRED' })];
    });
    await repo.graduateMember(dsGrad.manager, LIB_ID, MEM_ID, {
      leftDate: '2026-12-21', duration: '12 Months', exam: 'UPSC', alumniStatus: 'CLEARED_EXAM',
      designation: 'IAS', testimonial: null, depositStatus: 'REFUNDED', depositAmountMinor: 999999, releaseSeat: true,
    }, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    const gradLedger = gradQueries.filter((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(gradLedger.length, 3);
    assert.equal(gradLedger[1]?.params?.[8], 'UPI_CLEARING');
    for (const entry of gradLedger) {
      assert.match(entry.sql, /branch_id,\s*source_type,\s*source_id,\s*entry_date/);
      assert.match(entry.sql, /'SECURITY_DEPOSIT'/);
      assert.equal(entry.params?.[5], BR_A);
      assert.equal(entry.params?.[6], depId);
      assert.equal(entry.params?.[7], '2026-12-21');
    }
    const refundIns = gradQueries.find((q) => q.sql.includes('INSERT INTO public.admin_refunds'));
    assert.ok(refundIns, 'Expected canonical admin_refunds row');
    assert.equal(refundIns?.params?.[10], 'UPI');
    assert.equal(refundIns?.params?.[8], '40000');
    assert.equal(refundIns?.params?.[11], 'Priya Sharma');
    assert.ok(gradQueries.some((q) => q.sql.includes('FROM public.manager_fines') && q.sql.includes('currency = $4')));
    const alumniIns = gradQueries.find((q) => q.sql.includes('INSERT INTO public.manager_alumni_records'));
    assert.equal(alumniIns?.params?.[11], '50000');
    const depOutbox = gradQueries.find((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params?.[2] === MANAGER_MEMBERS_DIRECTORY_EVENTS.DEPOSIT_SETTLED);
    assert.equal(depOutbox?.params?.[3], depId);
    assert.ok(gradQueries.some((q) => q.sql.includes('UPDATE public.manager_payment_promises') && q.sql.includes("'BROKEN'::public.manager_payment_promises_status_enum")));
    assert.ok(gradQueries.some((q) => q.sql.includes('INSERT INTO public.manager_member_trust_scores')));
  });

  it('maps PENDING/deposit fields, blocks phone blacklist & non-FREE seats, syncs history/lockers, and flags truncated CSV', async () => {
    const pendingDom = ManagerMembersDirectoryMapper.toDomain(sampleRow({ status: 'PENDING', held_deposit_minor: '50000', plan_name: null, category: null }));
    assert.equal(pendingDom.status, 'Pending');
    assert.equal(pendingDom.type, '');
    assert.equal(pendingDom.securityDepositMinor, 50000);
    assert.equal(pendingDom.securityDeposit, 500);

    const readRepo = new ManagerMembersDirectoryReadRepository();
    const repo = new ManagerMembersDirectoryRepository(readRepo);
    const lockId = '99999999-9999-4999-8999-999999999999';
    const relQueries: Array<{ sql: string; params?: unknown[] }> = [];
    const dsRel = makeDs((sql, params) => {
      relQueries.push({ sql, params });
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
        return [{ id: MEM_ID, branch_id: BR_A, seat_id: SEAT_OLD, shift_id: null, locker_id: lockId, currency: 'INR', status: 'ACTIVE' }];
      }
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      return [sampleRow({ status: 'SUSPENDED', seat_code: null, locker_code: null })];
    });
    await repo.updateMemberStatus(dsRel.manager, LIB_ID, MEM_ID, { status: 'SUSPENDED', expiryDate: null, releaseSeat: true }, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    assert.ok(relQueries.some((q) => q.sql.includes('UPDATE public.manager_seat_allocation_history') && q.sql.includes("'RELEASED'")));
    assert.ok(relQueries.some((q) => q.sql.includes('UPDATE public.admin_lockers') && q.sql.includes("'FREE'")));

    const dsMaint = makeDs((sql) => {
      if (sql.includes('FROM public.admin_members')) return [{ id: MEM_ID, branch_id: BR_A, seat_id: SEAT_OLD, shift_id: null, locker_id: null, currency: 'INR', status: 'ACTIVE' }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_NEW, status: 'MAINTENANCE' }];
      return [];
    });
    await assert.rejects(() => repo.updateMemberProfile(dsMaint.manager, LIB_ID, MEM_ID, { seat: 'A-3' }, { actorBranchId: BR_A }), ManagerMembersDirectoryConflictException);

    const dsBan = makeDs((sql) => {
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ id: MEM_ID, branch_id: BR_A, seat_id: null, shift_id: null, locker_id: null, currency: 'INR', status: 'ACTIVE' }];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [{ id: 'ban-1' }];
      return [];
    });
    await assert.rejects(() => repo.updateMemberProfile(dsBan.manager, LIB_ID, MEM_ID, { phone: '9876500000' }, { actorBranchId: BR_A }), ManagerMembersDirectoryConflictException);

    const dsCsv = makeDs((sql) => (sql.includes('FROM public.libraries') ? [{ businessDate: '2026-12-21' }] : sql.includes('COUNT(*)') ? [{ total: 6000 }] : [sampleRow()]));
    const csv = await new ManagerMembersDirectoryService(dsCsv, readRepo, repo).exportCsv(LIB_ID, { plan: 'Gold', shift: 'Morning', gender: 'Female', expiringWithinDays: 7 }, {});
    assert.equal(csv.data.truncated, true);

    const joinCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const dsJoin = makeDs((sql, params) => {
      joinCalls.push({ sql, params });
      return sql.includes('COUNT(*)') ? [{ total: 0 }] : [];
    });
    await new ManagerMembersDirectoryService(dsJoin, readRepo, repo).listMembers(LIB_ID, { joinDateFrom: '2026-01-01', joinDateTo: '2026-12-31' }, {});
    assert.ok(joinCalls.some((q) => q.sql.includes('m.join_date >=') && q.sql.includes('m.join_date <=') && q.params?.includes('2026-01-01') && q.params?.includes('2026-12-31')));
    await assert.rejects(() => new ManagerMembersDirectoryService(dsJoin, readRepo, repo).listMembers(LIB_ID, { joinDateFrom: '2026-12-31', joinDateTo: '2026-01-01' }, {}), ManagerMembersDirectoryValidationException);
  });
});
