// RESPONSIBILITY: Behavioral unit tests for manager-lockers-management (enums, BigInt, RBAC, deposit cap, audit, errors).
// FLOW: npx tsx --test -> service / repository / mappers / guards / exceptions

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  MANAGER_LOCKER_STATUSES,
  MANAGER_LOCKERS_EVENTS,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  ManagerLockersManagementConflictException,
  ManagerLockersManagementDatabaseUnavailableException,
  ManagerLockersManagementForbiddenException,
  ManagerLockersManagementNotFoundException,
  ManagerLockersManagementTransactionFailedException,
  ManagerLockersManagementValidationException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import { mapManagerLockersManagementListToRag } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management-rag.mapper.js';
import {
  lockerMinorToSafeNumber,
  ManagerLockersManagementMapper,
  parseSafeLockerMinor,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management.mapper.js';
import { ManagerLockersManagementRepository } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management.repository.js';
import {
  assertValidLockerDate,
  normalizeLockerStatusFilter,
  sanitizeLockerText,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management-guard.helper.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';
import { MANAGERLOCKERSMANAGEMENT_8_STATES } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-tests/fixtures/manager-lockers-management-8states.fixture.js';
import { createManagerLockersManagementHarness } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-tests/harness/manager-lockers-management.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const LOCKER_ID = '44444444-4444-4444-8444-444444444444';
const MEM_ID = '55555555-5555-4555-8555-555555555555';
const DEP_ID = '66666666-6666-4666-8666-666666666666';
const ACTOR_ID = '77777777-7777-4777-8777-777777777777';

function sampleRow(overrides: Record<string, unknown> = {}) {
  return {
    uuid: LOCKER_ID, branch_id: BR_A, locker_code: 'L-01', status: 'OCCUPIED',
    student_name: 'Rohan', smart_id: 'SM-9', seat_number: 'A-1', key_number: 'KEY-L-01',
    allotted_date: '2026-12-01', expiry_date: '2026-12-31', lost_key_reported: false,
    lost_key_fine_minor_text: '0', ...overrides,
  };
}

function makeDs(handler: (sql: string, params?: unknown[]) => unknown) {
  const manager = { query: async (sql: string, params?: unknown[]) => handler(sql, params) } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(fn: (em: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
}

describe('ManagerLockersManagement behavioral suite', () => {
  it('supports 8 states, live locker enums, calendar date guard, BigInt, and dotted exceptions', () => {
    assert.equal(Object.keys(MANAGERLOCKERSMANAGEMENT_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_LOCKER_STATUSES], ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN']);
    assert.equal(normalizeLockerStatusFilter('occupied'), 'OCCUPIED');
    assert.throws(() => normalizeLockerStatusFilter('ALLOTTED'), ManagerLockersManagementValidationException);
    assert.throws(() => assertValidLockerDate('2026-02-31', 'expiryDate'), ManagerLockersManagementValidationException);
    assert.equal(sanitizeLockerText('<b>L-1\u0000</b>', 20), 'L-1');
    assert.equal(ManagerLockersManagementMapper.toDomain(sampleRow({ lost_key_fine_minor_text: '50000' })).lostKeyFineMinor, 50000);
    assert.throws(() => parseSafeLockerMinor('12.5', 'fine'), ManagerLockersManagementValidationException);
    assert.throws(() => lockerMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'fine'), ManagerLockersManagementValidationException);

    assert.equal(new ManagerLockersManagementValidationException().errorCode, 'MANAGER.LOCKERS.VALIDATION_FAILED');
    assert.equal(new ManagerLockersManagementForbiddenException().getStatus(), 403);
    assert.equal(new ManagerLockersManagementConflictException().getStatus(), 409);
    assert.equal(new ManagerLockersManagementNotFoundException().getStatus(), 404);
    assert.equal(new ManagerLockersManagementDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerLockersManagementTransactionFailedException().getStatus(), 500);
  });

  it('strips all PII in envelope RAG projection and handles empty pagination & DB errors', async () => {
    const rag = mapManagerLockersManagementListToRag({
      success: true,
      data: [{ ...ManagerLockersManagementMapper.toDomain(sampleRow()), email: 'a@b.com', phone: '999', libraryId: LIB_ID, token: 's' }],
      meta: createManagerLockersManagementHarness().buildMeta(1, 1, 25),
    }) as { format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 1);
    for (const k of ['student', 'smartId', 'email', 'phone', 'libraryId', 'token']) assert.equal(k in rag.data[0].metadata, false);

    const repo = new ManagerLockersManagementRepository();
    const svcEmpty = new ManagerLockersManagementService(makeDs((sql) => (sql.includes('FROM public.branches') ? [{ ok: 1 }] : sql.includes('COUNT(*)') ? [{ total: 0 }] : [])), repo);
    assert.equal((await svcEmpty.listLockers(LIB_ID, { page: 1, limit: 25, branchId: BR_A }, { actorBranchId: BR_A })).meta?.totalPages, 0);
    await assert.rejects(() => svcEmpty.listLockers(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A }), ManagerLockersManagementForbiddenException);
    await assert.rejects(() => new ManagerLockersManagementService(undefined, repo).listLockers(LIB_ID, {}), ManagerLockersManagementDatabaseUnavailableException);
    await assert.rejects(() => new ManagerLockersManagementService(makeDs(() => { throw new Error('pg'); }), repo).listLockers(LIB_ID, {}), ManagerLockersManagementTransactionFailedException);
  });

  it('allots with JWT actor, rejects busy/cross-branch/duplicate-member, and releases with conflict check', async () => {
    const repo = new ManagerLockersManagementRepository();
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const dsAllot = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'FREE', allotted_member_id: null }];
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ id: MEM_ID, locker_id: null, status: 'ACTIVE' }];
      if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Manager' }];
      return [sampleRow()];
    });
    await repo.allotLocker(dsAllot.manager, LIB_ID, LOCKER_ID, { memberId: MEM_ID, expiryDate: '2026-12-31', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    const upd = queries.find((q) => q.sql.includes('UPDATE public.admin_lockers'));
    assert.ok(upd && upd.sql.includes('revision = revision + 1') && upd.params?.[3] === ACTOR_ID && upd.params?.[4] === 'Priya Manager');
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params?.[2] === MANAGER_LOCKERS_EVENTS.UPDATED));

    await assert.rejects(() => repo.allotLocker(makeDs((sql) => (sql.includes('FROM public.admin_lockers') ? [{ id: LOCKER_ID, branch_id: BR_A, status: 'FREE', allotted_member_id: null }] : [{ id: MEM_ID, locker_id: null, status: 'SUSPENDED' }])).manager, LIB_ID, LOCKER_ID, { memberId: MEM_ID, expiryDate: null, businessDate: '2026-12-21' }, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);

    await assert.rejects(() => repo.allotLocker(makeDs(() => [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID }]).manager, LIB_ID, LOCKER_ID, { memberId: MEM_ID, expiryDate: null, businessDate: '2026-12-21' }, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);
    await assert.rejects(() => repo.releaseLocker(makeDs(() => [{ id: LOCKER_ID, branch_id: BR_A, status: 'FREE', allotted_member_id: null }]).manager, LIB_ID, LOCKER_ID, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);
    await assert.rejects(() => repo.releaseLocker(makeDs(() => [{ id: LOCKER_ID, branch_id: BR_B, status: 'OCCUPIED', allotted_member_id: MEM_ID }]).manager, LIB_ID, LOCKER_ID, { actorBranchId: BR_A }), ManagerLockersManagementForbiddenException);
  });

  it('reports lost key using live PENDING fine status (never UNPAID) and caps deposit deductions with FORFEITED', async () => {
    const repo = new ManagerLockersManagementRepository();
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const dsPending = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID }];
      return [sampleRow({ lost_key_reported: true, lost_key_fine_minor_text: '20000' })];
    });
    await repo.reportLostKey(dsPending.manager, LIB_ID, LOCKER_ID, { fineMinor: 20000, deductFromDeposit: false, vacateNow: false, businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    const fineIns = queries.find((q) => q.sql.includes('INSERT INTO public.manager_fines'));
    assert.ok(fineIns && fineIns.params?.[6] === 'PENDING');

    queries.length = 0;
    const dsForfeit = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID }];
      if (sql.includes('FROM public.admin_security_deposits')) return [{ id: DEP_ID, dep_text: '50000', ded_text: '30000' }];
      return [sampleRow({ status: 'MAINTENANCE', lost_key_reported: true })];
    });
    await repo.reportLostKey(dsForfeit.manager, LIB_ID, LOCKER_ID, { fineMinor: 20000, deductFromDeposit: true, vacateNow: true, businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_security_deposits') && q.params?.[4] === 'FORFEITED' && q.sql.includes('revision = revision + 1')));
    const ledgerIns = queries.find((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(ledgerIns);
    assert.match(ledgerIns.sql, /branch_id,\s*source_type,\s*source_id,\s*entry_date/);
    assert.match(ledgerIns.sql, /'SECURITY_DEPOSIT'/);
    assert.equal(ledgerIns.params?.[6], BR_A);
    assert.equal(ledgerIns.params?.[7], DEP_ID);
    assert.equal(ledgerIns.params?.[8], '2026-12-21');
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params?.[2] === MANAGER_LOCKERS_EVENTS.DEPOSIT_SETTLED));

    const dsTooMuch = makeDs((sql) => {
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID }];
      if (sql.includes('FROM public.admin_security_deposits')) return [{ id: DEP_ID, dep_text: '10000', ded_text: '5000' }];
      return [];
    });
    await assert.rejects(() => repo.reportLostKey(dsTooMuch.manager, LIB_ID, LOCKER_ID, { fineMinor: 20000, deductFromDeposit: true, vacateNow: false, businessDate: '2026-12-21' }, { actorBranchId: BR_A }), ManagerLockersManagementValidationException);
  });
});
