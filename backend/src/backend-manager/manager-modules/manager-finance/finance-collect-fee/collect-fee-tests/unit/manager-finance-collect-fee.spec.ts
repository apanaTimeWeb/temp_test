// RESPONSIBILITY: Behavioral unit tests for fee collection (modes, BigInt math, coupons, branch RBAC, audit+outbox, RAG, pagination, errors).
// FLOW: tsx --test -> manager-finance-collect-fee.spec.ts -> service | repositories | mappers | guards

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  MANAGER_COLLECT_FEE_EVENTS,
  MANAGER_COLLECT_FEE_PAYMENT_MODES,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  ManagerFinanceCollectFeeDatabaseUnavailableException,
  ManagerFinanceCollectFeeForbiddenException,
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeTransactionFailedException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { mapManagerFinanceCollectFeeListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee-rag.mapper.js';
import {
  bigIntMinorToSafeNumber,
  computeCouponCreditMinor,
  computeCouponDiscountMinor,
  parseSafeMinorBigInt,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee.mapper.js';
import { ManagerFinanceCollectFeeReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-read.repository.js';
import {
  fulfillLinkedPromiseAndTrustTx,
  settleOpenFinesFifoTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-settlement.helper.js';
import { ManagerFinanceCollectFeeRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee.repository.js';
import { normalizeCollectFeeMode } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee-guard.helper.js';
import { ManagerFinanceCollectFeeService } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee.service.js';
import { MANAGERFINANCECOLLECTFEE_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/fixtures/manager-finance-collect-fee-8states.fixture.js';
import { createManagerFinanceCollectFeeHarness } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-tests/harness/manager-finance-collect-fee.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '55555555-5555-4555-8555-555555555555';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const COUPON_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const REQ_ID = '77777777-7777-4777-8777-777777777777';

describe('ManagerFinanceCollectFee unit suite', () => {
  it('supports 8-state fixture, live PG payment modes, BANK_TRANSFER alias, and rejects CHEQUE', () => {
    assert.equal(Object.keys(MANAGERFINANCECOLLECTFEE_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_COLLECT_FEE_PAYMENT_MODES], ['CASH', 'UPI', 'CARD', 'BANK']);
    assert.equal(normalizeCollectFeeMode('bank_transfer'), 'BANK');
    assert.equal(normalizeCollectFeeMode('upi'), 'UPI');
    assert.throws(() => normalizeCollectFeeMode('CHEQUE'), ManagerFinanceCollectFeeValidationException);
  });

  it('computes BigInt minor-unit coupon math safely and rejects overflow/invalid strings', () => {
    assert.equal(computeCouponDiscountMinor('FLAT', 100, 120000), 10000);
    assert.equal(computeCouponDiscountMinor('FLAT', 99.5, 120000), 9950);
    assert.equal(computeCouponDiscountMinor('PERCENT', 12.5, 100000), 12500);
    assert.equal(computeCouponDiscountMinor('PERCENT', 15, 100000), 15000);
    assert.equal(computeCouponCreditMinor('FLAT', 100, 110000), 10000n);
    assert.equal(computeCouponCreditMinor('PERCENT', 20, 80000), 20000n);
    assert.equal(parseSafeMinorBigInt('120000', 'due'), 120000n);
    assert.throws(() => parseSafeMinorBigInt('12.5', 'due'), ManagerFinanceCollectFeeValidationException);
    assert.throws(() => bigIntMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'due'), ManagerFinanceCollectFeeValidationException);
  });

  it('strips PII and preserves envelope when mapping lookup response to RAG format', () => {
    const harness = createManagerFinanceCollectFeeHarness();
    const meta = harness.buildMeta(50, 2, 25);
    const rag = mapManagerFinanceCollectFeeListToRag({
      success: true,
      data: [{ id: MEMBER_ID, name: 'Aarav', phone: '9999999999', smartId: 'SM-1', libraryId: LIB_ID, planName: 'Gold', feeStatus: 'DUE', dueFeeMinor: 50000 }],
      meta,
    }) as { format: string; meta: { total: number }; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.total, 50);
    assert.equal(rag.data[0].source, 'manager-finance-collect-fee');
    for (const key of ['name', 'phone', 'smartId', 'libraryId']) assert.equal(key in rag.data[0].metadata, false);
    assert.equal(rag.data[0].metadata.dueFeeMinor, 50000);
  });

  it('validates coupons with tenant date, branch check, expiry, max_uses, and cross-branch 403', async () => {
    const readRepo = new ManagerFinanceCollectFeeReadRepository();
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const baseCoupon = {
      id: COUPON_ID, code: 'DIS-100', discount_type: 'FLAT', discount_value: 100, currency: 'INR',
      used_count: 0, max_uses: 10, valid_until: '2026-12-24', branch_applicability: 'MAIN BRANCH', status: 'ACTIVE', is_expired: false,
    };
    const mkEm = (branchName: string, override: Partial<typeof baseCoupon> = {}) => ({
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.admin_members')) return [{ branch_id: BRANCH_ID }];
        if (sql.includes('FROM public.branches')) return [{ name: branchName }];
        if (sql.includes('FROM public.admin_coupons')) return [{ ...baseCoupon, ...override }];
        return [];
      },
    }) as unknown as EntityManager;

    const ok = await readRepo.validateCoupon(mkEm('MAIN BRANCH'), LIB_ID, { code: 'dis-100', memberId: MEMBER_ID, amountMinor: 120000, businessDate: '2026-12-21' }, { actorBranchId: BRANCH_ID });
    assert.equal(ok.discountMinor, 10000);
    assert.equal(calls.some((c) => c.sql.includes('CURRENT_DATE')), false);
    assert.equal(calls.some((c) => c.sql.includes('valid_until < $3::date')), true);

    await assert.rejects(() => readRepo.validateCoupon(mkEm('SOUTH'), LIB_ID, { code: 'DIS-100', branchId: BRANCH_ID, businessDate: '2026-12-21' }, {}), ManagerFinanceCollectFeeValidationException);
    const byUuid = await readRepo.validateCoupon(
      mkEm('RENAMED BRANCH', { branch_applicability: BRANCH_ID }),
      LIB_ID,
      { code: 'DIS-100', branchId: BRANCH_ID, amountMinor: 120000, businessDate: '2026-12-21' },
      { actorBranchId: BRANCH_ID },
    );
    assert.equal(byUuid.couponId, COUPON_ID);
    await assert.rejects(() => readRepo.validateCoupon(mkEm('MAIN BRANCH', { is_expired: true }), LIB_ID, { code: 'DIS-100', branchId: BRANCH_ID, businessDate: '2026-12-21' }, {}), ManagerFinanceCollectFeeValidationException);
    await assert.rejects(() => readRepo.validateCoupon(mkEm('MAIN BRANCH', { used_count: 10 }), LIB_ID, { code: 'DIS-100', branchId: BRANCH_ID, businessDate: '2026-12-21' }, {}), ManagerFinanceCollectFeeValidationException);
    await assert.rejects(() => readRepo.validateCoupon(mkEm('MAIN BRANCH'), LIB_ID, { code: 'DIS-100', branchId: BRANCH_ID, businessDate: '2026-12-21' }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinanceCollectFeeForbiddenException);
    await assert.rejects(() => readRepo.validateCoupon({ query: async () => [] } as unknown as EntityManager, LIB_ID, { code: 'NOPE', businessDate: '2026-12-21' }, {}), ManagerFinanceCollectFeeNotFoundException);
  });

  it('collects fee atomically with FOR UPDATE, enum casts, revision bump, audit_logs, and FINANCE.PAYMENT.CREATED outbox', async () => {
    const readRepo = new ManagerFinanceCollectFeeReadRepository();
    const repo = new ManagerFinanceCollectFeeRepository(readRepo);
    const executed: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_staff st')) return [{ display_name: 'Priya Manager' }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, due_fee_minor_text: '120000', total_paid_minor_text: '0', currency: 'INR', revision: 1 }];
        }
        if (sql.includes('FROM public.branches')) return [{ name: 'MAIN BRANCH' }];
        if (sql.includes('FROM public.admin_coupons')) {
          return [{ id: COUPON_ID, code: 'DIS-100', discount_type: 'FLAT', discount_value: 100, currency: 'INR', used_count: 1, max_uses: 10, valid_until: '2026-12-24', branch_applicability: 'MAIN BRANCH', status: 'ACTIVE', is_expired: false }];
        }
        if (sql.includes('UPDATE public.admin_coupons')) {
          return [[{ id: COUPON_ID }], 1];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceCollectFeeService(ds, readRepo, repo);

    const res = await service.collectFee(
      LIB_ID,
      { memberId: MEMBER_ID, amountMinor: 110000, mode: 'BANK_TRANSFER' as 'BANK', couponCode: 'DIS-100', receivedBy: 'Spoofed' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID },
    );
    assert.equal(res.data.mode, 'BANK');
    assert.equal(res.data.discountMinor, 10000);
    assert.equal(res.data.remainingDueMinor, 0);
    assert.equal(res.data.feeStatus, 'PAID');
    assert.match(res.data.receiptNumber, /^RCP-20261221-[0-9A-F]{6}$/);

    const payInsert = executed.find((e) => e.sql.includes('INSERT INTO public.admin_payments'));
    assert.ok(payInsert);
    assert.equal(payInsert.params?.[10], 'BANK');
    assert.equal(payInsert.params?.[12], 'Priya Manager');

    const ledgerInsert = executed.find((e) => e.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(ledgerInsert);
    assert.match(ledgerInsert.sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(ledgerInsert.sql.includes("'PAYMENT'"));
    assert.equal(ledgerInsert.params?.[2], BRANCH_ID);
    assert.equal(ledgerInsert.params?.[3], payInsert.params?.[0]);
    assert.equal(ledgerInsert.params?.[4], '2026-12-21');

    const memberUpdate = executed.find((e) => e.sql.includes('UPDATE public.admin_members'));
    assert.ok(memberUpdate?.sql.includes('revision = revision + 1'));
    assert.ok(memberUpdate?.sql.includes('AND branch_id = $6::uuid'));
    assert.ok(memberUpdate?.sql.includes('::public.admin_members_fee_status_enum'));

    // Split MEMBER_FEE_REVENUE & FINE_REVENUE credits (B02) + blacklisted SUSPENDED stays SUSPENDED (B07) + future date rejected (B08)
    const splitCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const splitEm = {
      query: async (sql: string, params?: unknown[]) => {
        splitCalls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_blacklist_entries')) return [{ ok: 1 }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, status: 'SUSPENDED', phone: '9876543210', due_fee_minor_text: '100000', total_paid_minor_text: '0', currency: 'INR', revision: 1 }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const splitDs = { isInitialized: true, manager: splitEm, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(splitEm) } as unknown as DataSource;
    const splitSvc = new ManagerFinanceCollectFeeService(splitDs, readRepo, repo);
    await splitSvc.collectFee(
      LIB_ID,
      { memberId: MEMBER_ID, amountMinor: 100000, lateFeeMinor: 20000, mode: 'UPI', receivedBy: 'Fake Auditor' },
      { actorBranchId: BRANCH_ID, requestId: REQ_ID },
    );
    const splitLedger = splitCalls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    // Accrual accounting: settling accrued due_fee_minor credits ACCOUNTS_RECEIVABLE (not double MEMBER_FEE_REVENUE) + FINE_REVENUE for lateFeeMinor.
    assert.ok(splitLedger?.params?.includes('ACCOUNTS_RECEIVABLE') && splitLedger?.params?.includes('FINE_REVENUE'));
    const splitPay = splitCalls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.equal(splitPay?.params?.[12], 'SYSTEM');
    const splitMemberUpd = splitCalls.find((c) => c.sql.includes('UPDATE public.admin_members'));
    assert.equal(splitMemberUpd?.params?.[6], false);

    await assert.rejects(
      () => splitSvc.collectFee(LIB_ID, { memberId: MEMBER_ID, amountMinor: 10000, mode: 'CASH', paymentDate: '2099-01-01' }, { actorBranchId: BRANCH_ID }),
      ManagerFinanceCollectFeeValidationException,
    );

    // Partial FIFO fine settlement (B05) & promise minimum amount + unified trust score (B06)
    const fineCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const fineEm = {
      query: async (sql: string, params?: unknown[]) => {
        fineCalls.push({ sql, params });
        if (sql.includes('FROM public.manager_fines')) return [{ id: COUPON_ID, amount_minor_text: '30000', waived_minor_text: '0', paid_minor_text: '0' }];
        return [];
      },
    } as unknown as EntityManager;
    await settleOpenFinesFifoTx(fineEm, LIB_ID, BRANCH_ID, MEMBER_ID, REQ_ID, 10000n);
    const fineUpd = fineCalls.find((c) => c.sql.includes('UPDATE public.manager_fines'));
    assert.equal(fineUpd?.params?.[3], '10000');
    assert.equal(fineUpd?.params?.[4], 'PARTIAL');
    assert.ok(fineUpd?.sql.includes('revision = revision + 1'));

    const pCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const pEm = {
      query: async (sql: string, params?: unknown[]) => {
        pCalls.push({ sql, params });
        if (sql.includes('FOR UPDATE')) return [{ id: COUPON_ID, promised_minor_text: '200000' }];
        if (sql.includes('COUNT(*)::int AS total')) return [{ total: 2, changed: 1, fulfilled: 1, broken: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    await fulfillLinkedPromiseAndTrustTx(pEm, LIB_ID, BRANCH_ID, MEMBER_ID, COUPON_ID, '2026-12-21', 100n);
    assert.equal(pCalls.some((c) => c.sql.includes('UPDATE public.manager_payment_promises')), false);
    await fulfillLinkedPromiseAndTrustTx(pEm, LIB_ID, BRANCH_ID, MEMBER_ID, COUPON_ID, '2026-12-21', 200000n);
    const trustIns = pCalls.find((c) => c.sql.includes('INSERT INTO public.manager_member_trust_scores'));
    // 100 - 1*5 - 1*20 + 1*2 = 77
    assert.equal(trustIns?.params?.[3], 77);

    const subUpdate = executed.find((e) => e.sql.includes('UPDATE public.manager_member_subscriptions'));
    assert.ok(subUpdate?.sql.includes('AND branch_id = $2::uuid'));
    assert.ok(subUpdate?.sql.includes('ORDER BY created_at DESC, id DESC LIMIT 1'));

    const auditInsert = executed.find((e) => e.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(auditInsert);
    assert.equal(auditInsert.params?.length, 10);
    assert.equal(auditInsert.params?.[3], 'FINANCE_COLLECT_FEE');
    assert.equal(auditInsert.params?.[5], REQ_ID);
    const oldVal = JSON.parse(String(auditInsert.params?.[7])) as { dueFeeMinor: number };
    const newVal = JSON.parse(String(auditInsert.params?.[8])) as { remainingDueMinor: number };
    assert.equal(oldVal.dueFeeMinor, 120000);
    assert.equal(newVal.remainingDueMinor, 0);

    const outboxInsert = executed.find((e) => e.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outboxInsert);
    assert.equal(outboxInsert.params?.[2], MANAGER_COLLECT_FEE_EVENTS.PAYMENT_CREATED);
  });

  it('propagates lookup PaginationMeta, blocks cross-branch plan reads, and fails loudly on DB errors', async () => {
    const readRepo = new ManagerFinanceCollectFeeReadRepository();
    const repo = new ManagerFinanceCollectFeeRepository(readRepo);
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('COUNT(*)::int')) return [{ total: 1 }];
        if (sql.includes('FROM public.admin_members m')) {
          return [{ id: MEMBER_ID, smartId: 'SM-1', name: 'Aarav', phone: '9999999999', branchId: BRANCH_ID, planName: 'Gold', shiftName: 'Morning', seatNumber: 'A1', validUpto: '2026-12-31', status: 'ACTIVE', dueFeeMinorText: '50000', totalPaidMinorText: '70000', currency: 'INR', feeStatus: 'DUE' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerFinanceCollectFeeService(ds, readRepo, repo);

    const lookup = await service.lookupStudents(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(lookup.meta?.total, 1);
    assert.equal(lookup.data[0].dueFeeMinor, 50000);

    await assert.rejects(() => service.getStudentPlan(LIB_ID, MEMBER_ID, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinanceCollectFeeForbiddenException);
    const noDbService = new ManagerFinanceCollectFeeService(undefined, readRepo, repo);
    await assert.rejects(() => noDbService.lookupStudents(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceCollectFeeDatabaseUnavailableException);
    const errDs = { isInitialized: true, manager: { query: async () => { throw new Error('pg down'); } } } as unknown as DataSource;
    const errService = new ManagerFinanceCollectFeeService(errDs, readRepo, repo);
    await assert.rejects(() => errService.lookupStudents(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceCollectFeeTransactionFailedException);
  });

  it('routes collectionType=fine amount into lateFeeMinor so open fines settle FIFO without reducing tuition due', async () => {
    const readRepo = new ManagerFinanceCollectFeeReadRepository();
    const repo = new ManagerFinanceCollectFeeRepository(readRepo);
    const executed: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, plan_id: null, shift_id: null, locker_id: null, expiry_date: '2026-12-31', status: 'ACTIVE', phone: '9999999999', due_fee_minor_text: '120000', total_paid_minor_text: '0', currency: 'INR', revision: 1 }];
        }
        if (sql.includes('FROM public.manager_fines') && sql.includes('FOR UPDATE')) {
          return [{ id: COUPON_ID, amount_minor_text: '25000', waived_minor_text: '0', paid_minor_text: '0', currency: 'INR' }];
        }
        return [];
      },
    } as unknown as EntityManager;

    const receipt = await repo.collectFee(
      em,
      LIB_ID,
      { memberId: MEMBER_ID, amountMinor: 25000, lateFeeMinor: 0, mode: 'UPI', collectionType: 'fine', receivedBy: 'Manager', remark: 'Late fine', businessDate: '2026-12-21' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID },
    );

    assert.equal(receipt.amountMinor, 0);
    assert.equal(receipt.lateFeeMinor, 25000);
    assert.equal(receipt.remainingDueMinor, 120000);
    const fineUpdate = executed.find((e) => e.sql.includes('UPDATE public.manager_fines'));
    assert.ok(fineUpdate);
    assert.equal(fineUpdate.params?.[3], '25000');
    assert.equal(fineUpdate.params?.[4], 'PAID');
  });

  it('auto-fulfills matching open payment promises FIFO when promiseId is omitted and amountBig > 0n', async () => {
    const readRepo = new ManagerFinanceCollectFeeReadRepository();
    const repo = new ManagerFinanceCollectFeeRepository(readRepo);
    const executed: Array<{ sql: string; params?: unknown[] }> = [];
    const PTP_1 = '99999999-9999-4999-8999-999999999999';
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, plan_id: null, shift_id: null, locker_id: null, expiry_date: '2026-12-31', status: 'ACTIVE', phone: '9999999999', due_fee_minor_text: '120000', total_paid_minor_text: '0', currency: 'INR', revision: 1 }];
        }
        if (sql.includes('FROM public.manager_payment_promises') && sql.includes('IN (\'PENDING\', \'OVERDUE\')')) {
          return [{ id: PTP_1, promised_amount_minor: '50000' }];
        }
        if (sql.includes('FROM public.manager_payment_promises') && sql.includes('FOR UPDATE')) {
          return [{ id: PTP_1, promised_minor_text: '50000' }];
        }
        if (sql.includes('COUNT(*)::int AS total')) {
          return [{ total: 1, changed: 0, fulfilled: 1, broken: 0 }];
        }
        return [];
      },
    } as unknown as EntityManager;

    await repo.collectFee(
      em,
      LIB_ID,
      { memberId: MEMBER_ID, amountMinor: 60000, lateFeeMinor: 0, mode: 'UPI', receivedBy: 'Priya Manager', remark: 'Fee', businessDate: '2026-12-21' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID },
    );

    assert.ok(executed.some((e) => e.sql.includes('UPDATE public.manager_payment_promises') && e.params?.[3] === PTP_1));
    assert.ok(executed.some((e) => e.sql.includes('INSERT INTO public.manager_member_trust_scores')));
  });

  it('writes MEMBER_AUTO_REINSTATED audit_logs entry scoped to admin_members when auto-reactivating a SUSPENDED member (20.1)', async () => {
    const readRepo = new ManagerFinanceCollectFeeReadRepository();
    const repo = new ManagerFinanceCollectFeeRepository(readRepo);
    const executed: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{
            id: MEMBER_ID,
            branch_id: BRANCH_ID,
            plan_id: null,
            shift_id: null,
            locker_id: null,
            expiry_date: '2026-12-31',
            status: 'SUSPENDED',
            phone: '9876543210',
            due_fee_minor_text: '100000',
            total_paid_minor_text: '0',
            currency: 'INR',
            revision: 1,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    await repo.collectFee(
      em,
      LIB_ID,
      { memberId: MEMBER_ID, amountMinor: 100000, lateFeeMinor: 0, mode: 'CASH', receivedBy: 'Priya Manager', remark: 'Clear dues', businessDate: '2026-12-21' },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID },
    );

    const reinstateAudit = executed.find(
      (e) => e.sql.includes('INSERT INTO public.audit_logs') && e.params?.[3] === 'MEMBER_AUTO_REINSTATED',
    );
    assert.ok(reinstateAudit, 'Expected MEMBER_AUTO_REINSTATED audit_logs entry');
    assert.match(reinstateAudit.sql, /'admin_members'/);
    assert.equal(reinstateAudit.params?.[4], MEMBER_ID);
    assert.equal(reinstateAudit.params?.[6], LIB_ID);
    assert.match(String(reinstateAudit.params?.[8]), new RegExp(BRANCH_ID));
  });

  it('S13-B2: extends active member expiry past future expiry_date, excludes non-tuition composite items from monthly coverage, and extends locker despite unrelated due', async () => {
    const readRepo = new ManagerFinanceCollectFeeReadRepository();
    const repo = new ManagerFinanceCollectFeeRepository(readRepo);
    const LOCKER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const executed: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{
            id: MEMBER_ID, branch_id: BRANCH_ID, plan_id: COUPON_ID, shift_id: null, locker_id: LOCKER_ID,
            expiry_date: '2027-01-15', status: 'ACTIVE', phone: '9876543210',
            due_fee_minor_text: '50000', total_paid_minor_text: '100000', currency: 'INR', revision: 1,
          }];
        }
        if (sql.includes('FROM public.admin_membership_plans')) {
          return [{ name: 'Monthly', price_minor_text: '100000', duration_days: 30 }];
        }
        return [];
      },
    } as unknown as EntityManager;

    await assert.rejects(
      () => repo.collectFee(
        em,
        LIB_ID,
        {
          memberId: MEMBER_ID, amountMinor: 70000, lateFeeMinor: 0, mode: 'CASH',
          collectionType: 'monthly', billingMonth: '2026-12', monthsToRenew: 1,
          compositeItems: [{ id: 'seat_fee', label: 'Seat', amountMinor: 50000 }, { id: 'locker_fee', label: 'Locker', amountMinor: 20000 }],
          receivedBy: 'Manager', remark: 'Underpaid composite', businessDate: '2026-12-27',
        },
        { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID },
      ),
      ManagerFinanceCollectFeeValidationException,
    );

    executed.length = 0;
    await repo.collectFee(
      em,
      LIB_ID,
      {
        memberId: MEMBER_ID, amountMinor: 120000, lateFeeMinor: 20000, mode: 'UPI',
        collectionType: 'monthly', billingMonth: '2026-12', monthsToRenew: 1,
        compositeItems: [
          { id: 'seat_fee', label: 'Seat', amountMinor: 100000 },
          { id: 'locker_fee', label: 'Locker', amountMinor: 20000 },
          { id: 'late_fine', label: 'Late Fine', amountMinor: 20000 },
        ],
        receivedBy: 'Manager', remark: 'Composite renewal', businessDate: '2026-12-27',
      },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID },
    );
    const memUpd = executed.find((e) => e.sql.includes('UPDATE public.admin_members'));
    assert.equal(memUpd?.params?.[7], '2027-02-15');
    assert.ok(executed.some((e) => e.sql.includes('UPDATE public.admin_lockers')));
  });
});
