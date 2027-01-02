// RESPONSIBILITY: Behavioral unit tests for lockers-management (partial ledger, paid_at, guards, pricing fallback, quota).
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

const fakeQuota = { assertCanCreate: async () => undefined };

function sampleRow(overrides: Record<string, unknown> = {}) {
  return {
    uuid: LOCKER_ID, branch_id: BR_A, locker_code: 'L-01', status: 'OCCUPIED',
    student_name: 'Rohan', smart_id: 'SM-9', seat_number: 'A-1', key_number: 'KEY-L-01',
    allotted_date: '2026-12-01', expiry_date: '2026-12-31', lost_key_reported: false,
    lost_key_fine_minor_text: '0', held_deposit_minor_text: '100000', ...overrides,
  };
}

function makeDs(handler: (sql: string, params?: unknown[]) => unknown) {
  const manager = { query: async (sql: string, params?: unknown[]) => handler(sql, params) } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(fn: (em: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
}

describe('ManagerLockersManagement behavioral suite', () => {
  it('supports 8 states, live locker enums, BigInt, heldDepositMinor, and dotted exceptions', () => {
    assert.equal(Object.keys(MANAGERLOCKERSMANAGEMENT_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_LOCKER_STATUSES], ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN']);
    assert.equal(normalizeLockerStatusFilter('occupied'), 'OCCUPIED');
    assert.throws(() => normalizeLockerStatusFilter('ALLOTTED'), ManagerLockersManagementValidationException);
    assert.throws(() => assertValidLockerDate('2026-02-31', 'expiryDate'), ManagerLockersManagementValidationException);
    assert.equal(sanitizeLockerText('<b>L-1\u0000</b>', 20), 'L-1');
    const domain = ManagerLockersManagementMapper.toDomain(sampleRow({ lost_key_fine_minor_text: '50000', held_deposit_minor_text: '75000' }));
    assert.equal(domain.lostKeyFineMinor, 50000);
    assert.equal(domain.heldDepositMinor, 75000);
    assert.throws(() => parseSafeLockerMinor('12.5', 'fine'), ManagerLockersManagementValidationException);
    assert.throws(() => lockerMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'fine'), ManagerLockersManagementValidationException);

    assert.equal(new ManagerLockersManagementValidationException().errorCode, 'MANAGER.LOCKERS.VALIDATION_FAILED');
    assert.equal(new ManagerLockersManagementForbiddenException().getStatus(), 403);
    assert.equal(new ManagerLockersManagementConflictException().getStatus(), 409);
    assert.equal(new ManagerLockersManagementNotFoundException().getStatus(), 404);
    assert.equal(new ManagerLockersManagementDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerLockersManagementTransactionFailedException().getStatus(), 500);
  });

  it('strips PII/memberId/branchId in RAG, rejects past expiryDate, and falls back to pricing_rules', async () => {
    const rag = mapManagerLockersManagementListToRag({
      success: true,
      data: [{ ...ManagerLockersManagementMapper.toDomain(sampleRow()), memberId: MEM_ID, branchId: BR_A, email: 'a@b.com', phone: '999', libraryId: LIB_ID, token: 's' }],
      meta: createManagerLockersManagementHarness().buildMeta(1, 1, 25),
    }) as { format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 1);
    for (const k of ['student', 'smartId', 'memberId', 'branchId', 'email', 'phone', 'libraryId', 'token']) assert.equal(k in rag.data[0].metadata, false);

    const repo = new ManagerLockersManagementRepository();
    const dsRules = makeDs((sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-26' }];
      if (sql.includes('FROM public.admin_locker_policies')) return [];
      if (sql.includes('FROM public.admin_library_pricing_rules')) return [{ id: 'rule-1', config: { lockerDepositMinor: 50000, lostKeyFeeMinor: 15000 } }];
      if (sql.includes('COUNT(*)')) return [{ total: 0 }];
      return [];
    });
    const svc = new ManagerLockersManagementService(dsRules, repo, fakeQuota as never);
    assert.equal((await svc.listLockers(LIB_ID, { page: 1, limit: 25, branchId: BR_A }, { actorBranchId: BR_A })).meta?.totalPages, 0);
    const pol = await svc.getLockerPolicy(LIB_ID, BR_A, { actorBranchId: BR_A });
    assert.equal(pol.data?.source, 'pricing_rules');
    assert.equal(pol.data?.securityDepositMinor, 50000);
    await assert.rejects(() => svc.allotLocker(LIB_ID, LOCKER_ID, { memberId: MEM_ID, expiryDate: '2020-01-01' }, { actorBranchId: BR_A }), ManagerLockersManagementValidationException);
    await assert.rejects(() => svc.listLockers(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A }), ManagerLockersManagementForbiddenException);
    await assert.rejects(() => repo.createLocker(dsRules.manager, LIB_ID, { lockerCode: 'L-99', status: 'FREE' }, { actorId: ACTOR_ID }), ManagerLockersManagementValidationException);
    await assert.rejects(() => new ManagerLockersManagementService(undefined, repo, fakeQuota as never).listLockers(LIB_ID, {}), ManagerLockersManagementDatabaseUnavailableException);
  });

  it('allots with JWT actor and releases cleanly clearing lost_key_reported & guarding locker_id', async () => {
    const repo = new ManagerLockersManagementRepository();
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const dsRelease = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID, lost_key_reported: false }];
      return [sampleRow({ status: 'FREE', lost_key_reported: false })];
    });
    await repo.releaseLocker(dsRelease.manager, LIB_ID, LOCKER_ID, { actorId: ACTOR_ID, actorBranchId: BR_A });
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_lockers') && q.sql.includes('lost_key_reported = false') && q.sql.includes('seat_number = NULL')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_members') && q.sql.includes('AND locker_id = $4::uuid')));
    await assert.rejects(() => repo.releaseLocker(makeDs(() => [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID, lost_key_reported: true }]).manager, LIB_ID, LOCKER_ID, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);
    await assert.rejects(() => repo.releaseLocker(makeDs(() => [{ id: LOCKER_ID, branch_id: BR_B, status: 'OCCUPIED', allotted_member_id: MEM_ID }]).manager, LIB_ID, LOCKER_ID, { actorBranchId: BR_A }), ManagerLockersManagementForbiddenException);
  });

  it('posts balanced ledger & paid_minor/paid_at on PARTIAL lost-key deduction, blocks unoccupied & duplicate reports', async () => {
    const repo = new ManagerLockersManagementRepository();
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    // Partial deduction: ₹200 out of ₹1,000 deposit (status stays HELD, MUST still post ledger_entries for 20000!)
    const dsPartial = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID, lost_key_reported: false }];
      if (sql.includes('FROM public.admin_security_deposits') && sql.includes('FOR UPDATE')) return [{ id: DEP_ID, currency: 'INR', dep_text: '100000', ded_text: '0' }];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('SELECT currency FROM public.admin_members')) return [{ currency: 'INR' }];
      return [sampleRow({ lost_key_reported: true, lost_key_fine_minor_text: '20000' })];
    });
    await repo.reportLostKey(dsPartial.manager, LIB_ID, LOCKER_ID, { fineMinor: 20000, deductFromDeposit: true, vacateNow: false, businessDate: '2026-12-26' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    const depSel = queries.find((q) => q.sql.includes('FROM public.admin_security_deposits'));
    assert.ok(depSel && depSel.sql.includes('ORDER BY created_at ASC, id ASC'));
    const depUpd = queries.find((q) => q.sql.includes('UPDATE public.admin_security_deposits'));
    assert.ok(depUpd && depUpd.params?.[4] === 'HELD');
    const ledgerIns = queries.find((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(ledgerIns && ledgerIns.sql.includes('LOST_KEY_INCOME') && ledgerIns.params?.[3] === '20000');
    const fineIns = queries.find((q) => q.sql.includes('INSERT INTO public.manager_fines'));
    assert.ok(fineIns && fineIns.sql.includes('paid_at') && fineIns.sql.includes('NOW()') && fineIns.params?.[8] === '20000');

    // Unoccupied locker blocked (409)
    await assert.rejects(() => repo.reportLostKey(makeDs(() => [{ id: LOCKER_ID, branch_id: BR_A, status: 'FREE', allotted_member_id: null }]).manager, LIB_ID, LOCKER_ID, { fineMinor: 20000, deductFromDeposit: false, vacateNow: false, businessDate: '2026-12-26' }, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);
    // Non-deducted lost-key fine preserves member currency (USD, never hardcoded INR).
    queries.length = 0;
    const dsUsdFine = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID, lost_key_reported: false }];
      if (sql.includes('SELECT currency FROM public.admin_members')) return [{ currency: 'USD' }];
      return [sampleRow({ lost_key_reported: true, lost_key_fine_minor_text: '2000' })];
    });
    await repo.reportLostKey(dsUsdFine.manager, LIB_ID, LOCKER_ID, { fineMinor: 2000, deductFromDeposit: false, vacateNow: false, businessDate: '2026-12-26' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    const usdFineIns = queries.find((q) => q.sql.includes('INSERT INTO public.manager_fines'));
    assert.equal(usdFineIns?.params?.[6], 'USD');
    // Duplicate lost-key report blocked (409)
    await assert.rejects(() => repo.reportLostKey(makeDs(() => [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID, lost_key_reported: true }]).manager, LIB_ID, LOCKER_ID, { fineMinor: 20000, deductFromDeposit: false, vacateNow: false, businessDate: '2026-12-26' }, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);
    // Full forfeiture emits DEPOSIT_SETTLED
    queries.length = 0;
    const dsForfeit = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'OCCUPIED', allotted_member_id: MEM_ID, lost_key_reported: false }];
      if (sql.includes('FROM public.admin_security_deposits') && sql.includes('FOR UPDATE')) return [{ id: DEP_ID, currency: 'INR', dep_text: '50000', ded_text: '30000' }];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('SELECT currency FROM public.admin_members')) return [{ currency: 'INR' }];
      return [sampleRow({ status: 'MAINTENANCE', lost_key_reported: false })];
    });
    await repo.reportLostKey(dsForfeit.manager, LIB_ID, LOCKER_ID, { fineMinor: 20000, deductFromDeposit: true, vacateNow: true, businessDate: '2026-12-26' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params?.[2] === MANAGER_LOCKERS_EVENTS.DEPOSIT_SETTLED));

    // Duplicate active key_number in branch blocked with 409 on createLocker & allotLocker (S12-B5)
    const dsDupKeyCreate = makeDs((sql) => (sql.includes('UPPER(locker_code)') ? [] : sql.includes('COALESCE(key_number') ? [{ id: 'other-locker' }] : []));
    await assert.rejects(() => repo.createLocker(dsDupKeyCreate.manager, LIB_ID, { branchId: BR_A, lockerCode: 'L-02', status: 'FREE', keyNumber: 'KEY-L-01' }, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);
    const dsDupKeyAllot = makeDs((sql) => {
      if (sql.includes('FROM public.admin_lockers') && sql.includes('FOR UPDATE')) return [{ id: LOCKER_ID, branch_id: BR_A, status: 'FREE', allotted_member_id: null }];
      if (sql.includes('FROM public.admin_members')) return [{ id: MEM_ID, locker_id: null, status: 'ACTIVE' }];
      if (sql.includes('COALESCE(key_number')) return [{ id: 'other-locker' }];
      return [];
    });
    await assert.rejects(() => repo.allotLocker(dsDupKeyAllot.manager, LIB_ID, LOCKER_ID, { memberId: MEM_ID, businessDate: '2026-12-26', expiryDate: '2027-01-26', keyNumber: 'KEY-L-01' }, { actorBranchId: BR_A }), ManagerLockersManagementConflictException);
  });
});
