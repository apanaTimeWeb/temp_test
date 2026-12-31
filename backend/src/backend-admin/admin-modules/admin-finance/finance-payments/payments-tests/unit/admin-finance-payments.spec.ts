// RESPONSIBILITY: Unit specification covering 8 states, auth, spoofing prevention, calendar dates, double-entry ledger, audit/outbox, and error mapping.

import { Logger } from '@nestjs/common';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEPAYMENTS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/fixtures/admin-finance-payments-8states.fixture.js';
import { createAdminFinancePaymentsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/harness/admin-finance-payments.harness.js';
import { mapAdminFinancePaymentsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper.js';
import {
  AdminFinancePaymentsMapper,
  computeCouponCreditMinor,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';
import { AdminFinancePaymentsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments.repository.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';
import {
  AdminFinancePaymentsConflictException,
  AdminFinancePaymentsNotFoundException,
  AdminFinancePaymentsTransactionFailedException,
  AdminFinancePaymentsUnauthorizedException,
  AdminFinancePaymentsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';
import {
  ADMIN_FINANCE_PAYMENTS_EVENTS,
  ADMIN_FINANCE_PAYMENTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const PAYMENT_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'LIBRARY_OWNER' };

const BASE_ROW = {
  id: PAYMENT_ID,
  library_id: LIB_ID,
  branch_id: BRANCH_ID,
  receipt_number: 'REC-2026-ABCDEF12',
  member_id: MEMBER_ID,
  student_name: 'Neha Sharma',
  smart_id: 'SL-009',
  student_phone: '9876543210',
  student_email: 'neha@example.com',
  branch_name: 'South Wing',
  coupon_id: null,
  payment_date: '2026-04-10',
  amount_minor: '150000',
  late_fee_minor: '5000',
  currency: 'INR',
  mode: 'UPI',
  txn_id: 'UPI12345',
  received_by: ACTOR_ID,
  status: 'PAID',
  remark: 'Monthly plan',
  created_at: '2026-04-10T10:00:00.000Z',
};

describe('AdminFinancePayments unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEPAYMENTS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEPAYMENTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinancePaymentsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII including studentName, studentPhone, studentEmail, smartId, and receivedBy from RAG output', () => {
    const rag = mapAdminFinancePaymentsListToRag([
      { ...ADMINFINANCEPAYMENTS_8_STATES.populated.items[0], receiptNumber: 'REC-2026-1', studentName: 'Neha Sharma', studentPhone: '9876543210', studentEmail: 'a@b.com', smartId: 'SL-1', receivedBy: ACTOR_ID },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-payments');
    assert.equal(rag[0].title, 'REC-2026-1');
    for (const key of ['email', 'studentName', 'studentPhone', 'studentEmail', 'smartId', 'receivedBy']) {
      assert.equal(key in rag[0].metadata, false);
    }
  });

  it('fails closed on missing libraryId, escapes LIKE wildcards, and formats local Date safely', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const localMidnight = new Date(2026, 11, 20, 0, 0, 0);
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [{ ...BASE_ROW, payment_date: localMidnight }];
      },
    } as unknown as EntityManager;
    const service = new AdminFinancePaymentsService(
      { isInitialized: true, manager: mockManager } as unknown as DataSource,
      new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()),
    );

    await assert.rejects(() => service.listPayments(undefined), AdminFinancePaymentsValidationException);

    const res = await service.listPayments(LIB_ID, undefined, 'PAID', 'UPI', 2, 10, '50%_REC\\');
    assert.equal(res.meta?.total, 1);
    assert.equal(res.data[0]?.paymentDate, '2026-12-20');
    assert.equal(queries[0]?.params[3], '%50\\%\\_REC\\\\%');
    assert.match(queries[0]?.sql ?? '', /ESCAPE '\\'/);
    assert.match(queries[0]?.sql ?? '', /::public\.admin_payments_status_enum/);
    assert.match(queries[1]?.sql ?? '', /ORDER BY p\.payment_date DESC, p\.created_at DESC, p\.id DESC/);
  });

  it('requires verified actor UUID (401) and rejects invalid calendar paymentDate (2026-02-31)', async () => {
    const service = new AdminFinancePaymentsService(
      { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource,
      new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()),
    );
    await assert.rejects(() => service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, paymentDate: '2026-04-10', amountMinor: 1000, mode: 'CASH' }, undefined), AdminFinancePaymentsUnauthorizedException);
    await assert.rejects(() => service.reversePayment(LIB_ID, PAYMENT_ID, BRANCH_ID, {}), AdminFinancePaymentsUnauthorizedException);
    await assert.rejects(() => service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, paymentDate: '2026-02-31', amountMinor: 1000, mode: 'CASH' }, ACTOR), AdminFinancePaymentsValidationException);
  });

  it('ignores spoofed receivedBy, writes balanced double-entry ledger, audit_logs, and Rule 50 outbox events', async () => {
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    let memberFound = false;
    let reversible = true;

    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
        if (sql.includes('FROM public.admin_payments') && sql.includes('FOR UPDATE')) return reversible ? [{ id: PAYMENT_ID, branch_id: BRANCH_ID, payment_date: '2026-04-10' }] : [];
        if (sql.includes('FROM public.admin_refunds')) return [];
        if (sql.includes('INSERT INTO public.admin_payments')) return [BASE_ROW];
        if (sql.includes('UPDATE public.admin_payments')) return reversible ? [[{ ...BASE_ROW, status: 'REVERSED' }], 1] : [[], 0];
        if (sql.includes('SELECT status::text AS status FROM public.admin_payments')) return [{ status: 'REVERSED' }];
        if (sql.includes('FROM public.admin_members')) return memberFound ? [{ id: MEMBER_ID }] : [];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinancePaymentsService(ds, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));

    await assert.rejects(() => service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, paymentDate: '2026-04-10', amountMinor: 150000, mode: 'CASH' }, ACTOR), AdminFinancePaymentsNotFoundException);

    memberFound = true;
    const created = await service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, paymentDate: '2026-04-10', amountMinor: 150000, lateFeeMinor: 5000, mode: 'CASH', receivedBy: 'SPOOFED_USER' }, ACTOR);
    assert.equal(created.data.studentName, 'Neha Sharma');
    const insertPayCall = executed.find((q) => q.sql.includes('INSERT INTO public.admin_payments'));
    assert.equal(insertPayCall?.params[12], 'Priya Admin');

    const ledgerCalls = executed.filter((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(ledgerCalls.length, 1);
    const lp = ledgerCalls[0]!.params;
    assert.deepEqual([lp[7], lp[8], lp[9]], ['CASH_RECEIPTS', 'DEBIT', '155000']);
    assert.deepEqual([lp[18], lp[19], lp[20]], ['MEMBER_FEE_REVENUE', 'CREDIT', '150000']);
    assert.deepEqual([lp[29], lp[30], lp[31]], ['FINE_REVENUE', 'CREDIT', '5000']);

    const reversed = await service.reversePayment(LIB_ID, PAYMENT_ID, BRANCH_ID, ACTOR);
    assert.equal(reversed.data.status, 'REVERSED');
    const lockIdx = executed.findIndex((q) => q.sql.includes('FROM public.admin_payments') && q.sql.includes('FOR UPDATE'));
    const refundCheckIdx = executed.findIndex((q) => q.sql.includes('FROM public.admin_refunds'));
    assert.ok(lockIdx >= 0 && refundCheckIdx > lockIdx, 'Payment row MUST be locked FOR UPDATE before checking active refunds');

    reversible = false;
    await assert.rejects(() => service.reversePayment(LIB_ID, PAYMENT_ID, BRANCH_ID, ACTOR), AdminFinancePaymentsConflictException);

    const outboxCalls = executed.filter((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.deepEqual(outboxCalls.map((q) => q.params[2]), [ADMIN_FINANCE_PAYMENTS_EVENTS.CREATED, ADMIN_FINANCE_PAYMENTS_EVENTS.REVERSED]);
    assert.deepEqual(outboxCalls.map((q) => q.params[5]), [1, 1]);
  });

  it('throws typed AdminFinancePaymentsConflictException when coupon redemption fails', async () => {
    const COUPON_ID = '55555555-5555-4555-8555-555555555555';
    const txManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID }];
        if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
        if (sql.includes('FROM public.admin_payments') && sql.includes('FOR UPDATE')) return [{ id: PAYMENT_ID, branch_id: BRANCH_ID, payment_date: '2026-04-10' }];
        if (sql.includes('FROM public.admin_refunds')) return [];
        if (sql.includes('INSERT INTO public.admin_payments')) return [BASE_ROW];
        if (sql.includes('UPDATE public.admin_coupons')) return [[], 0];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinancePaymentsService(ds, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));
    await assert.rejects(
      () => service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, couponId: COUPON_ID, paymentDate: '2026-04-10', amountMinor: 1000, mode: 'CASH' }, ACTOR),
      AdminFinancePaymentsConflictException,
    );
  });

  it('computes ISO-4217 coupon discounts, guards 100%, caps at due, and posts/reverses PAYMENT_DISCOUNT ledger entries', async () => {
    assert.equal(computeCouponCreditMinor('FLAT', 200, 80000, 'INR', 100000n), 20000n);
    assert.equal(computeCouponCreditMinor('FLAT', 500, 80000, 'INR', 100000n), 20000n);
    assert.equal(computeCouponCreditMinor('FLAT', 500, 1000, 'JPY', 2000n), 500n);
    assert.equal(computeCouponCreditMinor('PERCENT', 10, 90000, 'INR', 100000n), 10000n);
    assert.equal(computeCouponCreditMinor('PERCENT', 100, 50000, 'INR', 100000n), 0n);

    const COUPON_ID = '55555555-5555-4555-8555-555555555555';
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_payments')) return [{ ...BASE_ROW, coupon_id: COUPON_ID, amount_minor: '90000', late_fee_minor: '0' }];
        if (sql.includes('UPDATE public.admin_payments')) return [[{ ...BASE_ROW, coupon_id: COUPON_ID, amount_minor: '90000', late_fee_minor: '0', status: 'REVERSED' }], 1];
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID, currency: 'INR', due_fee_minor: '100000' }];
        if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
        if (sql.includes('FROM public.admin_payments') && sql.includes('FOR UPDATE')) return [{ id: PAYMENT_ID, branch_id: BRANCH_ID, payment_date: '2026-04-10' }];
        if (sql.includes('FROM public.admin_refunds')) return [];
        if (sql.includes('FROM public.admin_coupons') && sql.includes('FOR UPDATE')) return [{ id: COUPON_ID, discount_type: 'PERCENT', discount_value: 10, currency: 'INR', used_count: 0, max_uses: 10 }];
        if (sql.includes('UPDATE public.admin_coupons') && sql.includes('RETURNING')) return [[{ id: COUPON_ID, discount_type: 'PERCENT', discount_value: 10, currency: 'INR' }], 1];
        if (sql.includes("source_type = 'PAYMENT_DISCOUNT'") && sql.includes('SUM(amount_minor_units)')) return [{ discount_minor: '10000' }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinancePaymentsService(ds, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));

    await service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, couponId: COUPON_ID, paymentDate: '2026-04-10', amountMinor: 90000, mode: 'CASH' }, ACTOR);
    const discountLedger = executed.find((q) => q.sql.includes("'PAYMENT_DISCOUNT'"));
    assert.ok(discountLedger, 'Expected PAYMENT_DISCOUNT ledger entry');
    assert.equal(discountLedger.params[3], '10000');
    assert.equal(discountLedger.params[6], BRANCH_ID);
    assert.equal(discountLedger.params[7], PAYMENT_ID);
    assert.equal(discountLedger.params[8], '2026-04-10');
    const subUpdate = executed.find((q) => q.sql.includes('UPDATE public.manager_member_subscriptions'));
    assert.equal(subUpdate?.params[4], '10000');
    assert.doesNotMatch(subUpdate?.sql ?? '', /\brevision\b/i);

    await service.reversePayment(LIB_ID, PAYMENT_ID, BRANCH_ID, ACTOR);
    const refundCheckSql = executed.find((q) => q.sql.includes('FROM public.admin_refunds'))?.sql ?? '';
    assert.match(refundCheckSql, /'REQUESTED'/);
    const revSubUpdate = [...executed].reverse().find((q) => q.sql.includes('UPDATE public.manager_member_subscriptions'));
    assert.doesNotMatch(revSubUpdate?.sql ?? '', /\brevision\b/i);
    const revDiscountLedger = executed.find((q) => q.sql.includes("'PAYMENT_DISCOUNT_REVERSAL'"));
    assert.ok(revDiscountLedger, 'Expected PAYMENT_DISCOUNT_REVERSAL ledger entry');
    assert.equal(revDiscountLedger.params[3], '10000');
  });

  it('maps PG 23505 -> 409, 22P02 -> 400, and unknown errors -> safe 500 with PII-free logger', async () => {
    const makeErrSvc = (err: Error) => new AdminFinancePaymentsService({ isInitialized: true, manager: { query: async () => { throw err; } } } as unknown as DataSource, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('dup'), { code: '23505' })).listPayments(LIB_ID), AdminFinancePaymentsConflictException);
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('bad'), { code: '22P02' })).listPayments(LIB_ID), AdminFinancePaymentsValidationException);

    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = (msg: unknown) => { logged.push(String(msg)); };
    try {
      await assert.rejects(() => makeErrSvc(Object.assign(new Error('phone 9876543210'), { code: '57P01' })).listPayments(LIB_ID), AdminFinancePaymentsTransactionFailedException);
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0] ?? '', /^PAYMENTS_DB_ERROR name=Error pgCode=57P01$/);
    assert.doesNotMatch(logged[0] ?? '', /9876543210/);

    const fwSvc = new AdminFinancePaymentsService(
      { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource,
      new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()),
    );
    const fwRes = await fwSvc.listFinesAndWaivers(LIB_ID, BRANCH_ID);
    assert.equal(fwRes.message, ADMIN_FINANCE_PAYMENTS_MESSAGES.FINES_WAIVERS_LISTED);
  });

  it('snapshots historical plan/shift/period columns on createPayment and maps nullable fields cleanly', async () => {
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
        if (sql.includes('INSERT INTO public.admin_payments')) {
          return [{
            ...BASE_ROW,
            plan_name: String(params[14] ?? ''),
            shift_name: String(params[15] ?? ''),
            period_start: params[16] ?? null,
            period_end: params[17] ?? null,
          }];
        }
        if (sql.includes('FOR UPDATE OF m')) {
          return [{
            id: MEMBER_ID,
            currency: 'INR',
            due_fee_minor: '150000',
            plan_name: 'Quarterly Gold',
            shift_name: 'Evening',
            period_start: '2026-04-01',
            period_end: '2026-06-30',
          }];
        }
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinancePaymentsService(ds, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));

    const created = await service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, paymentDate: '2026-04-10', amountMinor: 150000, mode: 'CASH' }, ACTOR);
    const insertCall = executed.find((q) => q.sql.includes('INSERT INTO public.admin_payments'));
    assert.deepEqual(insertCall?.params.slice(14, 18), ['Quarterly Gold', 'Evening', '2026-04-01', '2026-06-30']);
    assert.equal(created.data.planName, 'Quarterly Gold');
    assert.equal(created.data.shiftName, 'Evening');
    assert.equal(created.data.periodStart, '2026-04-01');
    assert.equal(created.data.periodEnd, '2026-06-30');

    const nullMapped = new AdminFinancePaymentsMapper().toDomain({ ...BASE_ROW, plan_name: null, shift_name: null, period_start: null, period_end: null });
    assert.equal(nullMapped.planName, null);
    assert.equal(nullMapped.shiftName, null);
    assert.equal(nullMapped.periodStart, null);
    assert.equal(nullMapped.periodEnd, null);
  });

  it('auto-fulfills open manager_payment_promises FIFO when Admin collects a covering payment', async () => {
    const PTP_1 = '77777777-7777-4777-8777-777777777777';
    const PTP_2 = '88888888-8888-4888-8888-888888888888';
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.users')) return [{ display_name: 'Admin User' }];
        if (sql.includes('INSERT INTO public.admin_payments')) return [{ ...BASE_ROW, amount_minor: '100000' }];
        if (sql.includes('FOR UPDATE OF m')) return [{ id: MEMBER_ID, currency: 'INR', due_fee_minor: '200000' }];
        if (sql.includes('FROM public.manager_payment_promises') && sql.includes('FOR UPDATE')) {
          return [
            { id: PTP_1, promised_amount_minor: '60000' },
            { id: PTP_2, promised_amount_minor: '80000' },
          ];
        }
        if (sql.includes('COUNT(*)::int AS total')) {
          return [{ total: 2, changed: 0, fulfilled: 1, broken: 0 }];
        }
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinancePaymentsService(ds, new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper()));

    await service.createPayment(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, paymentDate: '2026-04-10', amountMinor: 100000, mode: 'UPI' }, ACTOR);
    const ptpUpdates = executed.filter((q) => q.sql.includes('UPDATE public.manager_payment_promises'));
    assert.equal(ptpUpdates.length, 1);
    assert.equal(ptpUpdates[0]?.params[2], PTP_1);
    assert.equal(ptpUpdates[0]?.params[3], '2026-04-10');
    assert.match(ptpUpdates[0]?.sql ?? '', /'FULFILLED'::public\.manager_payment_promises_status_enum/);
    const trustUpsert = executed.find((q) => q.sql.includes('INSERT INTO public.manager_member_trust_scores'));
    assert.ok(trustUpsert);
    assert.equal(trustUpsert.params[3], 100);
    assert.equal(trustUpsert.params[7], 'RELIABLE');
  });
});
