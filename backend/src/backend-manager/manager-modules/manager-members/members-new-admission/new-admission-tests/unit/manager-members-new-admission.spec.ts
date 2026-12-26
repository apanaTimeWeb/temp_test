// RESPONSIBILITY: Behavioral unit tests for members-new-admission (403, strict mode, BigInt coupon, calendar date, locks, audit, outbox, RAG).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MANAGER_NEW_ADMISSION_ERRORS,
  MANAGER_NEW_ADMISSION_EVENTS,
  MANAGER_NEW_ADMISSION_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionDatabaseUnavailableException,
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionTransactionFailedException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { mapManagerMembersNewAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission-rag.mapper.js';
import { resolvePlanShiftPriceMinor, validateAndNormalizeAdmissionAmounts } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-bill-guard.helper.js';
import { ManagerMembersNewAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission.repository.js';
import {
  assertValidAdmDate,
  computeCouponDiscountMinorBigInt,
  normalizeAdmPaymentMode,
  resolveScopedAdmBranch,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission-guard.helper.js';
import { ManagerMembersNewAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission.service.js';
import { MANAGERMEMBERSNEWADMISSION_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/fixtures/manager-members-new-admission-8states.fixture.js';
import { createManagerMembersNewAdmissionHarness } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/harness/manager-members-new-admission.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRANCH_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PLAN_ID = '22222222-2222-4222-8222-222222222222';
const SHIFT_ID = '33333333-3333-4333-8333-333333333333';
const SEAT_ID = '44444444-4444-4444-8444-444444444444';
const LOCKER_ID = '55555555-5555-4555-8555-555555555555';
const ENQ_ID = '66666666-6666-4666-8666-666666666666';
const MEMBER_ID = '77777777-7777-4777-8777-777777777777';
const ACTOR_ID = '88888888-8888-4888-8888-888888888888';

interface QueryCall { sql: string; params: unknown[] }

function makeMockDb(handler: (sql: string, params: unknown[]) => unknown) {
  const calls: QueryCall[] = [];
  const em = {
    query: async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params });
      return handler(sql, params);
    },
  } as unknown as EntityManager;
  const ds = {
    isInitialized: true,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
  } as unknown as DataSource;
  return { ds, calls };
}

describe('ManagerMembersNewAdmission unit suite', () => {
  it('validates 8 states, BigInt coupon math, strict paymentMode, calendar dates, and dotted errors', () => {
    assert.equal(Object.keys(MANAGERMEMBERSNEWADMISSION_8_STATES).length, 8);
    assert.equal(createManagerMembersNewAdmissionHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(computeCouponDiscountMinorBigInt('FLAT', 150, 50000), 15000);
    assert.equal(computeCouponDiscountMinorBigInt('PERCENT', 15, 1003), 150);
    assert.equal(normalizeAdmPaymentMode('upi'), 'UPI');
    assert.throws(() => normalizeAdmPaymentMode('CRYPTO'), ManagerNewAdmissionValidationException);
    assert.throws(() => assertValidAdmDate('2026-02-30', 'dob'), ManagerNewAdmissionValidationException);
    assert.throws(() => resolveScopedAdmBranch(BRANCH_B, { actorBranchId: BRANCH_A }), ManagerNewAdmissionForbiddenException);
    assert.equal(new ManagerNewAdmissionValidationException().errorCode, MANAGER_NEW_ADMISSION_ERRORS.VALIDATION_FAILED.errorCode);
    assert.equal(new ManagerNewAdmissionForbiddenException().getStatus(), 403);
    assert.equal(new ManagerNewAdmissionConflictException().getStatus(), 409);
    assert.equal(new ManagerNewAdmissionNotFoundException().getStatus(), 404);
    assert.equal(new ManagerNewAdmissionDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerNewAdmissionTransactionFailedException().getStatus(), 500);
    assert.match(MANAGER_NEW_ADMISSION_MESSAGES.ADMITTED, /^MANAGER\.NEW_ADMISSION\./);
  });

  it('strips referrer/member PII and preserves RAG envelope', () => {
    const out = mapManagerMembersNewAdmissionListToRag({
      success: true, statusCode: 200, message: MANAGER_NEW_ADMISSION_MESSAGES.OPTIONS_LOADED, requestId: 'req-1',
      data: { id: BRANCH_A, referrers: [{ name: 'Asha' }], name: 'Secret', phone: '9876543210', libraryId: LIB_ID, status: 'ACTIVE' },
    }) as { format: string; success: boolean; data: { source: string; metadata: Record<string, unknown> } };
    assert.equal(out.format, 'rag');
    assert.equal(out.success, true);
    assert.equal(out.data.source, 'manager-members-new-admission');
    for (const k of ['referrers', 'name', 'phone', 'libraryId', 'email']) {
      assert.equal(k in out.data.metadata, false);
    }
    assert.equal(out.data.metadata.status, 'ACTIVE');
  });

  it('admits member atomically with tenant date, locks, revision+1, deposit, enquiry conversion, audit, and registered events', async () => {
    const repo = new ManagerMembersNewAdmissionRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, price_minor: '100000', duration_days: 30, currency: 'INR' }];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, status: 'FREE', seat_code: 'A1' }];
      if (sql.includes('FROM public.admin_lockers')) return [{ id: LOCKER_ID, status: 'FREE' }];
      if (sql.includes('FROM public.admin_enquiries')) return [{ id: ENQ_ID, branch_id: BRANCH_A }];
      if (sql.includes('INSERT INTO public.admin_members')) {
        return [{
          id: MEMBER_ID, member_code: 'SM-123456', name: 'Riya', phone: '9876543210', email: 'riya@example.com',
          branch_id: BRANCH_A, shift_id: SHIFT_ID, seat_id: SEAT_ID, locker_id: LOCKER_ID, plan_id: PLAN_ID,
          status: 'ACTIVE', fee_status: 'PAID', join_date: '2026-12-21', expiry_date: '2027-01-20',
          total_paid_minor: '100000', due_fee_minor: '0', currency: 'INR',
        }];
      }
      return [];
    });
    const service = new ManagerMembersNewAdmissionService(ds, repo);
    const res = await service.admitMember(LIB_ID, {
      branchId: BRANCH_A, fullName: '<b>Riya</b>', phone: '9876543210', email: 'riya@example.com',
      shiftId: SHIFT_ID, seatId: SEAT_ID, lockerId: LOCKER_ID, planId: PLAN_ID,
      amountPaidMinor: 100000, securityDepositMinor: 50000, paymentMode: 'upi', enquiryId: ENQ_ID,
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID });

    assert.equal(res.statusCode, 201);
    const insMember = calls.find((c) => c.sql.includes('INSERT INTO public.admin_members'));
    assert.ok(insMember);
    assert.equal(insMember.params[4], 'Riya');
    assert.equal(insMember.params[12], '2026-12-21');
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_seats') && c.sql.includes('revision = revision + 1')));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_lockers') && c.sql.includes('revision = revision + 1')));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_enquiries') && c.sql.includes('revision = revision + 1')));
    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    const depInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_security_deposits'));
    const ledgerInserts = calls.filter((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(payInsert && depInsert);
    assert.equal(ledgerInserts.length, 2);
    assert.match(ledgerInserts[0].sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(ledgerInserts[0].sql.includes("'ADMISSION'"));
    assert.equal(ledgerInserts[0].params[7], BRANCH_A);
    assert.equal(ledgerInserts[0].params[8], payInsert.params[0]);
    assert.equal(ledgerInserts[0].params[9], '2026-12-21');
    assert.match(ledgerInserts[1].sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(ledgerInserts[1].sql.includes("'SECURITY_DEPOSIT'"));
    assert.equal(ledgerInserts[1].params[7], BRANCH_A);
    assert.equal(ledgerInserts[1].params[8], depInsert.params[0]);
    assert.equal(ledgerInserts[1].params[9], '2026-12-21');
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    const outboxTypes = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params[2]);
    for (const ev of [
      MANAGER_NEW_ADMISSION_EVENTS.MEMBER_CREATED,
      MANAGER_NEW_ADMISSION_EVENTS.SEAT_ALLOCATED,
      MANAGER_NEW_ADMISSION_EVENTS.LOCKER_UPDATED,
      MANAGER_NEW_ADMISSION_EVENTS.PAYMENT_CREATED,
      MANAGER_NEW_ADMISSION_EVENTS.DEPOSIT_CREATED,
      MANAGER_NEW_ADMISSION_EVENTS.ENQUIRY_UPDATED,
    ]) {
      assert.ok(outboxTypes.includes(ev), `Expected event ${ev}`);
    }

    const { ds: dupDs } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, price_minor: '100000', duration_days: 30, currency: 'INR' }];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, status: 'FREE', seat_code: 'A1' }];
      if (sql.includes('FROM public.admin_enquiries')) return [{ id: ENQ_ID, branch_id: BRANCH_A, status: 'CONVERTED' }];
      return [];
    });
    const dupService = new ManagerMembersNewAdmissionService(dupDs, repo);
    await assert.rejects(
      () => dupService.admitMember(LIB_ID, {
        branchId: BRANCH_A, fullName: 'Riya', phone: '9876543210',
        shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID,
        amountPaidMinor: 100000, paymentMode: 'upi', enquiryId: ENQ_ID,
      }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }),
      (err: unknown) => err instanceof Error && err.message.includes('already been converted'),
    );
  });

  it('resolves plan shiftRatesMinor override case-insensitively and enforces it in admission bill guard', () => {
    assert.equal(resolvePlanShiftPriceMinor('100000', { morning: 80000, fullDay: 140000 }, 'Morning Shift'), 80000);
    assert.equal(resolvePlanShiftPriceMinor('100000', { morning: 80000, fullDay: 140000 }, 'Full Day'), 140000);
    assert.equal(resolvePlanShiftPriceMinor('100000', { morning: 80000 }, 'Night Shift'), '100000');
    assert.equal(resolvePlanShiftPriceMinor('100000', null, 'Morning Shift'), '100000');

    // Without coupon, discount exceeding shift-specific override (80000) when forcing net payable to 0 must reject.
    assert.throws(() =>
      validateAndNormalizeAdmissionAmounts({
        amountPaidMinor: 0,
        dueFeeMinor: 0,
        discountMinor: 90000,
        planPriceMinor: resolvePlanShiftPriceMinor('100000', { morning: 80000 }, 'Morning Shift'),
        hasCoupon: false,
      }),
    );
    const ok = validateAndNormalizeAdmissionAmounts({
      amountPaidMinor: 80000,
      dueFeeMinor: 0,
      discountMinor: 0,
      planPriceMinor: resolvePlanShiftPriceMinor('100000', { morning: 80000 }, 'Morning Shift'),
      hasCoupon: false,
    });
    assert.equal(ok.netPayableBig, 80000n);
  });
});
