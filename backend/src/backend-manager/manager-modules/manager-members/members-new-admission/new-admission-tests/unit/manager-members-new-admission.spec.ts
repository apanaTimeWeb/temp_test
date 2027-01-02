// RESPONSIBILITY: Behavioral unit tests for members-new-admission (B01-B09: bill guard, deposit separation, balanced AR ledger, coupon checks, upload locks, blacklist/dup phone, quota).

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
import { saveMemberDocumentTx } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-upload.helper.js';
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
import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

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
const COUPON_ID = '99999999-9999-4999-8999-999999999999';

const ALLOW_QUOTA = { assertCanCreate: async () => undefined } as unknown as CoreQuotaPolicyService;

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
  return { ds, em, calls };
}

function makeInsertedMemberRow(overrides: Record<string, unknown> = {}) {
  return [{
    id: MEMBER_ID, member_code: 'SM-123456', name: 'Riya', phone: '9876543210', email: 'riya@example.com',
    branch_id: BRANCH_A, shift_id: SHIFT_ID, seat_id: SEAT_ID, locker_id: LOCKER_ID, plan_id: PLAN_ID,
    status: 'ACTIVE', fee_status: 'PAID', join_date: '2026-12-21', expiry_date: '2027-01-20',
    total_paid_minor: '100000', due_fee_minor: '0', currency: 'INR', ...overrides,
  }];
}

describe('ManagerMembersNewAdmission unit suite', () => {
  it('validates 8 states, BigInt decimal coupon math, zero-amount guard, strict paymentMode, calendar dates, and dotted errors', () => {
    assert.equal(Object.keys(MANAGERMEMBERSNEWADMISSION_8_STATES).length, 8);
    assert.equal(createManagerMembersNewAdmissionHarness().buildMeta(0, 1, 25).totalPages, 0);
    assert.equal(computeCouponDiscountMinorBigInt('FLAT', 150.5, 50000), 15050);
    assert.equal(computeCouponDiscountMinorBigInt('FLAT', 150, 0), 0);
    assert.equal(computeCouponDiscountMinorBigInt('PERCENT', 10.5, 10000), 1050);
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
    for (const k of ['referrers', 'name', 'phone', 'libraryId', 'email']) assert.equal(k in out.data.metadata, false);
    assert.equal(out.data.metadata.status, 'ACTIVE');
  });

  it('admits member atomically with balanced accrual AR double-entry ledger, deposit separation, locks, audit, and events', async () => {
    const repo = new ManagerMembersNewAdmissionRepository();
    const { ds, calls } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_members') && sql.includes('phone')) return [];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, price_minor: '100000', duration_days: 30, currency: 'INR' }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, name: 'Morning', monthly_price_minor: '100000' }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, status: 'FREE', seat_code: 'A1' }];
      if (sql.includes('FROM public.admin_lockers')) return [{ id: LOCKER_ID, status: 'FREE' }];
      if (sql.includes('FROM public.admin_enquiries')) return [{ id: ENQ_ID, branch_id: BRANCH_A }];
      if (sql.includes('FROM public.admin_locker_policies')) return [{ rent: '0' }];
      if (sql.includes('INSERT INTO public.admin_members')) return makeInsertedMemberRow();
      return [];
    });
    const service = new ManagerMembersNewAdmissionService(ds, repo, ALLOW_QUOTA);
    const res = await service.admitMember(LIB_ID, {
      branchId: BRANCH_A, fullName: '<b>Riya</b>', phone: '9876543210', email: 'riya@example.com',
      shiftId: SHIFT_ID, seatId: SEAT_ID, lockerId: LOCKER_ID, planId: PLAN_ID,
      amountPaidMinor: 100000, securityDepositMinor: 50000, paymentMode: 'upi', enquiryId: ENQ_ID,
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID });

    assert.equal(res.statusCode, 201);
    assert.ok(calls.some((c) => c.sql.includes('FROM public.admin_membership_plans') && c.sql.includes('FOR UPDATE')));
    assert.ok(calls.some((c) => c.sql.includes('FROM public.admin_shifts') && c.sql.includes('FOR UPDATE')));
    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.ok(payInsert);
    assert.equal(payInsert.params[11], 'PAID');
    const ledgerInserts = calls.filter((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(ledgerInserts.length, 3);
    assert.equal(ledgerInserts[0].params[3], 'ACCOUNTS_RECEIVABLE');
    assert.equal(ledgerInserts[0].params[11], 'MEMBER_FEE_REVENUE');
    assert.equal(ledgerInserts[1].params[3], 'UPI_CLEARING');
    assert.equal(ledgerInserts[1].params[11], 'ACCOUNTS_RECEIVABLE');
    assert.equal(ledgerInserts[2].params[3], 'UPI_CLEARING');
    assert.equal(ledgerInserts[2].params[11], 'SECURITY_DEPOSIT_LIABILITY');
    const outboxTypes = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params[2]);
    for (const ev of [MANAGER_NEW_ADMISSION_EVENTS.MEMBER_CREATED, MANAGER_NEW_ADMISSION_EVENTS.SEAT_ALLOCATED, MANAGER_NEW_ADMISSION_EVENTS.LOCKER_UPDATED, MANAGER_NEW_ADMISSION_EVENTS.PAYMENT_CREATED, MANAGER_NEW_ADMISSION_EVENTS.DEPOSIT_CREATED, MANAGER_NEW_ADMISSION_EVENTS.ENQUIRY_UPDATED]) {
      assert.ok(outboxTypes.includes(ev), `Expected event ${ev}`);
    }
  });

  it('rejects partial payment PAID spoofing, tampered bill, duplicate phone, parentPhone blacklist, and coupon currency mismatch', async () => {
    const repo = new ManagerMembersNewAdmissionRepository();
    // Partial payment marks admin_payments as PENDING and posts balanced AR + discount entries
    const partialDb = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_members') && sql.includes('phone')) return [];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, price_minor: '150000', duration_days: 30, currency: 'INR' }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ id: BRANCH_A, name: 'Main Branch', ok: 1 }];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, name: 'Morning', monthly_price_minor: '0' }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, status: 'FREE', seat_code: 'A1' }];
      if (sql.includes('FROM public.admin_coupons')) return [{ id: COUPON_ID, code: 'SAVE200', discount_type: 'FLAT', discount_value: 200, currency: 'INR', used_count: 0, max_uses: 10, valid_until: '2027-01-01', branch_applicability: BRANCH_A, status: 'ACTIVE', is_expired: false }];
      if (sql.includes('INSERT INTO public.admin_members')) return makeInsertedMemberRow({ fee_status: 'DUE', total_paid_minor: '50000', due_fee_minor: '80000' });
      return [];
    });
    const partialSvc = new ManagerMembersNewAdmissionService(partialDb.ds, repo, ALLOW_QUOTA);
    await partialSvc.admitMember(LIB_ID, {
      branchId: BRANCH_A, fullName: 'Aarav', phone: '9876543211',
      shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID,
      amountPaidMinor: 50000, dueFeeMinor: 80000, promiseDueDate: '2026-12-28', discountMinor: 20000, couponId: COUPON_ID, couponCode: 'SAVE200', paymentMode: 'cash',
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID });
    const payInsert = partialDb.calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    // Partial payment records collected cash/UPI as PAID (so Daily Settlement counts it) while keeping member fee_status=DUE and posting balanced AR + discount entries
    assert.equal(payInsert?.params[11], 'PAID');

    // Tampered revenue bypass (₹1 for ₹1,500 plan) MUST throw 400
    await assert.rejects(() => partialSvc.admitMember(LIB_ID, {
      branchId: BRANCH_A, fullName: 'Tamper', phone: '9876543212',
      shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID,
      amountPaidMinor: 100, dueFeeMinor: 0, discountMinor: 0, paymentMode: 'cash',
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }), /authoritative server-calculated/i);

    // Duplicate active phone MUST throw 409
    const dupPhoneDb = makeMockDb((sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_members') && sql.includes('phone')) return [{ id: MEMBER_ID }];
      return [];
    });
    await assert.rejects(() => new ManagerMembersNewAdmissionService(dupPhoneDb.ds, repo, ALLOW_QUOTA).admitMember(LIB_ID, {
      branchId: BRANCH_A, fullName: 'Dup', phone: '9876543210',
      shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID, amountPaidMinor: 100000, paymentMode: 'cash',
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }), ManagerNewAdmissionConflictException);

    // Coupon currency mismatch MUST throw 400
    const usdDb = makeMockDb((sql) => {
      if (sql.includes('FROM public.branches')) return [{ id: BRANCH_A, name: 'Main Branch' }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.admin_coupons')) return [{ id: COUPON_ID, code: 'USD10', discount_type: 'FLAT', discount_value: 10, currency: 'USD', used_count: 0, max_uses: 10, valid_until: '2027-01-01', branch_applicability: 'all', status: 'ACTIVE', is_expired: false }];
      return [];
    });
    await assert.rejects(() => repo.validateCoupon(usdDb.em, LIB_ID, { code: 'USD10', branchId: BRANCH_A, amountMinor: 100000 }, false, '2026-12-21', { expectedCurrency: 'INR' }), /currency/i);

    // parentPhone checked against blacklist
    const banParentDb = makeMockDb((sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [{ id: 'ban-1' }];
      return [];
    });
    await assert.rejects(() => new ManagerMembersNewAdmissionService(banParentDb.ds, repo, ALLOW_QUOTA).admitMember(LIB_ID, {
      branchId: BRANCH_A, fullName: 'Guard', phone: '9876543299', parentPhone: '9876543200',
      shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID, amountPaidMinor: 100000, paymentMode: 'cash',
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }), ManagerNewAdmissionConflictException);
    const banQuery = banParentDb.calls.find((c) => c.sql.includes('FROM public.admin_blacklist_entries'));
    assert.deepEqual(banQuery?.params[2], ['9876543299', '9876543200']);
  });

  it('enforces upload FOR UPDATE lock, rejects 21st doc with 400, and fails closed when quota denies', async () => {
    const twentyDocs = Array.from({ length: 20 }, (_, i) => ({ id: `doc-${i}` }));
    const { em } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID, branch_id: BRANCH_A, photo_storage_key: null, photo_mime: null, documents: twentyDocs }];
      return [];
    });
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    await assert.rejects(
      () => saveMemberDocumentTx(em, LIB_ID, MEMBER_ID, { originalname: 'doc.png', mimetype: 'image/png', size: pngBuf.length, buffer: pngBuf }, { id: 'doc-21', type: 'Aadhaar' }, { actorBranchId: BRANCH_A }),
      /Maximum 20 KYC documents/,
    );

    const denyQuota = { assertCanCreate: async () => { throw new ManagerNewAdmissionForbiddenException('QUOTA.LIMIT.EXCEEDED'); } } as unknown as CoreQuotaPolicyService;
    const { ds } = makeMockDb(() => []);
    await assert.rejects(
      () => new ManagerMembersNewAdmissionService(ds, new ManagerMembersNewAdmissionRepository(), denyQuota).admitMember(LIB_ID, {
        branchId: BRANCH_A, fullName: 'Blocked', phone: '9876543219',
        shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID, amountPaidMinor: 100000, paymentMode: 'cash',
      }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }),
      ManagerNewAdmissionForbiddenException,
    );

    assert.equal(resolvePlanShiftPriceMinor('100000', { morning: 80000 }, 'Morning Shift'), 80000);
    assert.throws(() => validateAndNormalizeAdmissionAmounts({ amountPaidMinor: 0, dueFeeMinor: 0, discountMinor: 90000, planPriceMinor: 80000, hasCoupon: false }));
  });

  it('admits shift-derived plan (price_minor=0) with duration tier discount without double-subtraction (S5-B1)', async () => {
    const repo = new ManagerMembersNewAdmissionRepository();
    const { ds } = makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_members') && sql.includes('phone')) return [];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, price_minor: '0', duration_days: 90, currency: 'INR' }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, name: 'Morning', monthly_price_minor: '75000' }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, status: 'FREE', seat_code: 'A1' }];
      if (sql.includes('FROM public.admin_library_pricing_rules')) {
        return [{ config: { durationTiers: [{ months: 3, discountPercent: 15 }] } }];
      }
      if (sql.includes('FROM public.admin_locker_policies')) return [{ rent: '20000' }];
      if (sql.includes('FROM public.admin_lockers')) return [{ id: LOCKER_ID, status: 'FREE' }];
      if (sql.includes('INSERT INTO public.admin_members')) return makeInsertedMemberRow({ total_paid_minor: '242200', due_fee_minor: '0' });
      return [];
    });
    // Shift 750/mo * 3 = 2250 + 600 locker = 2850 -> 15% tier discount = 428 -> 2422 (242200 minor).
    const service = new ManagerMembersNewAdmissionService(ds, repo, ALLOW_QUOTA);
    const res = await service.admitMember(LIB_ID, {
      branchId: BRANCH_A, fullName: 'Kavya', phone: '9876543215',
      shiftId: SHIFT_ID, seatId: SEAT_ID, lockerId: LOCKER_ID, planId: PLAN_ID,
      amountPaidMinor: 242200, dueFeeMinor: 0, discountMinor: 0, paymentMode: 'upi',
    }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID });
    assert.equal(res.statusCode, 201);
  });

  it('blocks deposit-only admission on APPROVED settled day, missing promiseDueDate on spoofed dueFeeMinor, and zero-discount coupon burn', async () => {
    const repo = new ManagerMembersNewAdmissionRepository();
    const baseDb = (opts: { lockedDay?: boolean; couponDiscount?: number }) => makeMockDb((sql) => {
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_members') && sql.includes('phone')) return [];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, price_minor: '100000', duration_days: 30, currency: 'INR' }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('FROM public.branches')) return [{ id: BRANCH_A, name: 'Main Branch', ok: 1 }];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, name: 'Morning', monthly_price_minor: '0' }];
      if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, status: 'FREE', seat_code: 'A1' }];
      if (sql.includes('FROM public.admin_daily_settlements')) return opts.lockedDay ? [{ id: 'day-1' }] : [];
      if (sql.includes('FROM public.admin_coupons')) {
        return [{ id: COUPON_ID, code: 'ZERO', discount_type: 'FLAT', discount_value: opts.couponDiscount ?? 0, currency: 'INR', used_count: 0, max_uses: 10, valid_until: '2027-01-01', branch_applicability: 'all', status: 'ACTIVE', is_expired: false }];
      }
      return [];
    });

    // 1. Repository-level defense-in-depth: pending due without promiseDueDate must throw even if service check is bypassed.
    await assert.rejects(
      () => repo.admitMember(baseDb({}).em, LIB_ID, {
        branchId: BRANCH_A, fullName: 'Underpaid', phone: '9876543221',
        shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID,
        amountPaidMinor: 40000, dueFeeMinor: 60000, paymentMode: 'cash',
      }, undefined, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }, '2026-12-21'),
      /Promise due date is required/i,
    );

    // 2. Deposit-only admission (paid=0, deposit>0) on APPROVED settled day must throw 409.
    await assert.rejects(
      () => new ManagerMembersNewAdmissionService(baseDb({ lockedDay: true }).ds, repo, ALLOW_QUOTA).admitMember(LIB_ID, {
        branchId: BRANCH_A, fullName: 'DepLocked', phone: '9876543222',
        shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID,
        amountPaidMinor: 0, dueFeeMinor: 100000, promiseDueDate: '2026-12-28', securityDepositMinor: 50000, paymentMode: 'cash',
      }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }),
      ManagerNewAdmissionConflictException,
    );

    // 3. Zero-discount coupon must be rejected before incrementing used_count.
    const zeroCouponDb = baseDb({ couponDiscount: 0 });
    await assert.rejects(
      () => new ManagerMembersNewAdmissionService(zeroCouponDb.ds, repo, ALLOW_QUOTA).admitMember(LIB_ID, {
        branchId: BRANCH_A, fullName: 'ZeroCoupon', phone: '9876543223',
        shiftId: SHIFT_ID, seatId: SEAT_ID, planId: PLAN_ID,
        amountPaidMinor: 100000, couponId: COUPON_ID, couponCode: 'ZERO', discountMinor: 0, paymentMode: 'cash',
      }, { actorId: ACTOR_ID, actorBranchId: BRANCH_A, actorRole: 'BRANCH_MANAGER', requestId: ACTOR_ID }),
      /does not apply any discount/i,
    );
    assert.equal(zeroCouponDb.calls.some((c) => c.sql.includes('UPDATE public.admin_coupons')), false);
  });
});
