// RESPONSIBILITY: Behavioral unit tests for manager-finance-subscriptions (enums, BigInt, UTC months, RBAC, audit, errors).
// FLOW: npx tsx --test -> service / readRepo / writeRepo / mappers / guards / exceptions

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  MANAGER_SUBSCRIPTION_STATUSES,
  MANAGER_SUBSCRIPTIONS_EVENTS,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  ManagerFinanceSubscriptionsConflictException,
  ManagerFinanceSubscriptionsDatabaseUnavailableException,
  ManagerFinanceSubscriptionsForbiddenException,
  ManagerFinanceSubscriptionsNotFoundException,
  ManagerFinanceSubscriptionsTransactionFailedException,
  ManagerFinanceSubscriptionsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';
import { mapManagerFinanceSubscriptionsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions-rag.mapper.js';
import {
  addCalendarMonthsUtc,
  ManagerFinanceSubscriptionsMapper,
  parseSafeSubMinor,
  subMinorToSafeNumber,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions.mapper.js';
import { ManagerFinanceSubscriptionsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-read.repository.js';
import { ManagerFinanceSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.js';
import {
  escapeSubCsvCell,
  normalizeSubPaymentMode,
  normalizeSubStatusFilter,
  runSubOp,
  sanitizeSubText,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-services/manager-finance-subscriptions-guard.helper.js';
import { ManagerFinanceSubscriptionsService } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-services/manager-finance-subscriptions.service.js';
import { dispatchSubscriptionsBulkNotifyTx } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-notify.helper.js';
import { MANAGERFINANCESUBSCRIPTIONS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-tests/fixtures/manager-finance-subscriptions-8states.fixture.js';
import { createManagerFinanceSubscriptionsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-tests/harness/manager-finance-subscriptions.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const SUB_ID = '44444444-4444-4444-8444-444444444444';
const MEM_ID = '55555555-5555-4555-8555-555555555555';
const PLAN_ID = '66666666-6666-4666-8666-666666666666';
const SHIFT_ID = '77777777-7777-4777-8777-777777777777';
const ACTOR_ID = '88888888-8888-4888-8888-888888888888';

function sampleSqlRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SUB_ID, branchId: BR_A, memberId: MEM_ID, smartId: 'SM-101', studentName: 'Riya',
    planId: PLAN_ID, planName: 'Gold', shiftName: 'Morning', startDate: '2026-12-01', endDate: '2026-12-31',
    baseAmountMinorText: '120000', discountMinorText: '20000', totalAmountMinorText: '100000',
    paidAmountMinorText: '100000', dueAmountMinorText: '0', currency: 'INR', status: 'ACTIVE', ...overrides,
  };
}

function makeDs(handler: (sql: string, params?: unknown[]) => unknown) {
  const manager = { query: async (sql: string, params?: unknown[]) => handler(sql, params) } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(fn: (em: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
}

describe('ManagerFinanceSubscriptions behavioral suite', () => {
  it('enforces 8 states, live PG enums, modes, text sanitize, formula CSV, and dotted exceptions', () => {
    assert.equal(Object.keys(MANAGERFINANCESUBSCRIPTIONS_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_SUBSCRIPTION_STATUSES], ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'CANCELLED']);
    assert.equal(normalizeSubStatusFilter('active'), 'ACTIVE');
    assert.equal(normalizeSubStatusFilter('ALL'), undefined);
    assert.throws(() => normalizeSubStatusFilter('PENDING'), ManagerFinanceSubscriptionsValidationException);
    assert.equal(normalizeSubPaymentMode('BANK_TRANSFER'), 'BANK');
    assert.throws(() => normalizeSubPaymentMode('CHEQUE'), ManagerFinanceSubscriptionsValidationException);
    assert.equal(sanitizeSubText('<script>Hi\u0000</script>', 20), 'Hi');
    assert.equal(escapeSubCsvCell('@SUM(1)'), `"'@SUM(1)"`);
    assert.equal(escapeSubCsvCell('  =CMD()'), `"'  =CMD()"`);
    assert.equal(escapeSubCsvCell('\uFEFF+1'), `"'\uFEFF+1"`);
    assert.equal(new ManagerFinanceSubscriptionsValidationException().errorCode, 'MANAGER.SUBSCRIPTIONS.VALIDATION_FAILED');
    assert.equal(new ManagerFinanceSubscriptionsForbiddenException().getStatus(), 403);
    assert.equal(new ManagerFinanceSubscriptionsConflictException().getStatus(), 409);
    assert.equal(new ManagerFinanceSubscriptionsNotFoundException().getStatus(), 404);
    assert.equal(new ManagerFinanceSubscriptionsDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerFinanceSubscriptionsTransactionFailedException().getStatus(), 500);
  });

  it('handles BigInt minor units, clamps UTC month-end dates, and strips PII in envelope RAG', () => {
    assert.equal(ManagerFinanceSubscriptionsMapper.toDomain(sampleSqlRow()).totalAmountMinor, 100000);
    assert.throws(() => parseSafeSubMinor('10.2', 'base'), ManagerFinanceSubscriptionsValidationException);
    assert.throws(() => subMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'base'), ManagerFinanceSubscriptionsValidationException);
    assert.equal(addCalendarMonthsUtc('2026-01-31', 1), '2026-02-28');
    assert.equal(addCalendarMonthsUtc('2024-01-31', 1), '2024-02-29');

    const rag = mapManagerFinanceSubscriptionsListToRag({
      success: true,
      data: [{ ...ManagerFinanceSubscriptionsMapper.toDomain(sampleSqlRow()), email: 'a@b.com', phone: '999', libraryId: LIB_ID, token: 'sec' }],
      meta: createManagerFinanceSubscriptionsHarness().buildMeta(1, 1, 25),
    }) as { format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 1);
    for (const k of ['email', 'phone', 'name', 'studentName', 'smartId', 'libraryId', 'token']) assert.equal(k in rag.data[0].metadata, false);
  });

  it('lists with totalPages=0, blocks cross-branch 403, exports tenant CSV, and propagates 503/500', async () => {
    const readRepo = new ManagerFinanceSubscriptionsReadRepository();
    const repo = new ManagerFinanceSubscriptionsRepository(readRepo);
    const dsEmpty = makeDs((sql) => (sql.includes('FROM public.branches') ? [{ ok: 1 }] : sql.includes('COUNT(*)') ? [{ total: 0 }] : []));
    const svcEmpty = new ManagerFinanceSubscriptionsService(dsEmpty, readRepo, repo);
    const res = await svcEmpty.listSubscriptions(LIB_ID, { page: 1, limit: 25, branchId: BR_A }, { actorBranchId: BR_A });
    assert.equal(res.meta?.totalPages, 0);
    await assert.rejects(() => svcEmpty.listSubscriptions(LIB_ID, { branchId: BR_B }, { actorBranchId: BR_A }), ManagerFinanceSubscriptionsForbiddenException);

    const dsCsv = makeDs((sql) => (sql.includes('FROM public.libraries') ? [{ businessDate: '2026-12-21' }] : sql.includes('COUNT(*)') ? [{ total: 1 }] : [sampleSqlRow({ studentName: '+CMD()' })]));
    const csv = await new ManagerFinanceSubscriptionsService(dsCsv, readRepo, repo).exportCsv(LIB_ID, {}, {});
    assert.equal(csv.data.filename, 'manager-subscriptions-2026-12-21.csv');
    assert.match(csv.data.csv, /"'\+CMD\(\)"/);
    assert.match(csv.data.csv, /Total \(INR\),Paid \(INR\),Due \(INR\)/);
    assert.match(csv.data.csv, /,1000\.00,1000\.00,0\.00,/);

    await assert.rejects(() => new ManagerFinanceSubscriptionsService(undefined, readRepo, repo).listSubscriptions(LIB_ID, {}), ManagerFinanceSubscriptionsDatabaseUnavailableException);
    await assert.rejects(() => new ManagerFinanceSubscriptionsService(makeDs(() => { throw new Error('db fail'); }), readRepo, repo).listSubscriptions(LIB_ID, {}), ManagerFinanceSubscriptionsTransactionFailedException);
  });

  it('cancels with revision+1, seat/locker/history release, reason/audit/event, repeat 409 & cross-branch 403', async () => {
    const readRepo = new ManagerFinanceSubscriptionsReadRepository();
    const repo = new ManagerFinanceSubscriptionsRepository(readRepo);
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const locked = (status: string, branch = BR_A) => ({ id: SUB_ID, branch_id: branch, member_id: MEM_ID, plan_id: PLAN_ID, shift_id: SHIFT_ID, end_date: '2026-12-31', currency: 'INR', status });

    const ds = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.manager_member_subscriptions') && sql.includes('FOR UPDATE')) return [locked('ACTIVE')];
      if (sql.includes('FROM public.manager_member_subscriptions') && sql.includes('id <> $4::uuid')) return [];
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ seat_id: 'seat-1', locker_id: 'lock-1', status: 'ACTIVE' }];
      return [sampleSqlRow({ status: 'CANCELLED' })];
    });
    const out = await repo.cancelSubscription(ds.manager, LIB_ID, SUB_ID, { reason: 'Moved city', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    assert.equal(out.status, 'CANCELLED');
    const subUpdate = queries.find((q) => q.sql.includes('UPDATE public.manager_member_subscriptions'));
    assert.ok(subUpdate && subUpdate.sql.includes('revision = revision + 1'));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_seats')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_lockers')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.manager_seat_allocation_history')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_members') && q.sql.includes("EXPIRED")));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params?.[2] === MANAGER_SUBSCRIPTIONS_EVENTS.CANCELLED));
    await assert.rejects(() => repo.cancelSubscription(makeDs(() => [locked('CANCELLED')]).manager, LIB_ID, SUB_ID, { reason: 'Dup', businessDate: '2026-12-21' }, { actorBranchId: BR_A }), ManagerFinanceSubscriptionsConflictException);
    await assert.rejects(() => repo.cancelSubscription(makeDs(() => [locked('ACTIVE', BR_B)]).manager, LIB_ID, SUB_ID, { reason: 'Bad', businessDate: '2026-12-21' }, { actorBranchId: BR_A }), ManagerFinanceSubscriptionsForbiddenException);
  });

  it('renews with server plan price, prior due preservation, blacklist 409, and upgrades with exact match (zero wildcard/fallback)', async () => {
    const readRepo = new ManagerFinanceSubscriptionsReadRepository();
    const repo = new ManagerFinanceSubscriptionsRepository(readRepo);
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const locked = { id: SUB_ID, branch_id: BR_A, member_id: MEM_ID, plan_id: PLAN_ID, shift_id: SHIFT_ID, end_date: '2026-01-31', currency: 'INR', status: 'ACTIVE' };

    const dsRenew = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.manager_member_subscriptions') && sql.includes('FOR UPDATE')) return [locked];
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ id: MEM_ID, status: 'ACTIVE', phone: '9876543210', currency: 'INR', due_fee_minor_text: '300000', seat_id: null, locker_id: null }];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_staff')) return [{ displayName: 'Asha Manager' }];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, name: 'Gold', price_minor_text: '120000', duration_days: 30, currency: 'INR', status: 'ACTIVE', branch_applicability: 'ALL' }];
      if (sql.includes('FROM public.admin_daily_settlements')) return [];
      return [sampleSqlRow({ startDate: '2026-01-31', endDate: '2026-02-28' })];
    });
    await repo.renewSubscription(dsRenew.manager, LIB_ID, SUB_ID, { months: 1, amountPaidMinor: 100000, discountMinor: 20000, paymentMode: 'BANK', referenceNo: 'TXN-1', businessDate: '2026-01-10' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    const renewPay = queries.find((q) => q.sql.includes('INSERT INTO public.admin_payments'));
    assert.ok(renewPay && renewPay.params?.[9] === 'BANK' && renewPay.params?.[11] === 'Asha Manager');
    const memberUpdate = queries.find((q) => q.sql.includes('UPDATE public.admin_members'));
    assert.ok(memberUpdate && memberUpdate.sql.includes('revision = revision + 1'));
    // Prior ₹3,000 due preserved when paying ₹1,000 on ₹1,200 - ₹200 = ₹1,000 cycle!
    assert.equal(memberUpdate?.params?.[4], '300000');
    const renewLedger = queries.find((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(renewLedger);
    assert.match(renewLedger.sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.deepEqual(queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events')).map((q) => q.params?.[2]), [MANAGER_SUBSCRIPTIONS_EVENTS.RENEWED, MANAGER_SUBSCRIPTIONS_EVENTS.PAYMENT_CREATED]);

    // Blocked/blacklisted guard check
    const dsBlocked = makeDs((sql) => {
      if (sql.includes('FROM public.manager_member_subscriptions') && sql.includes('FOR UPDATE')) return [locked];
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ id: MEM_ID, status: 'BLOCKED', phone: '9876543210', currency: 'INR', due_fee_minor_text: '0', seat_id: null, locker_id: null }];
      return [];
    });
    await assert.rejects(() => repo.renewSubscription(dsBlocked.manager, LIB_ID, SUB_ID, { months: 1, amountPaidMinor: 100000, discountMinor: 0, paymentMode: 'UPI', referenceNo: null, businessDate: '2026-01-10' }, { actorId: ACTOR_ID, actorBranchId: BR_A }), ManagerFinanceSubscriptionsConflictException);

    // Upgrade exact lookup (404 when plan missing — zero silent fallback!)
    const dsMissingPlan = makeDs((sql) => {
      if (sql.includes('FROM public.manager_member_subscriptions') && sql.includes('FOR UPDATE')) return [locked];
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ id: MEM_ID, status: 'ACTIVE', phone: '9876543210', currency: 'INR', due_fee_minor_text: '0', seat_id: null, locker_id: null }];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, name: 'Full Day' }];
      if (sql.includes('FROM public.admin_membership_plans')) return [];
      return [];
    });
    await assert.rejects(() => repo.upgradeSubscription(dsMissingPlan.manager, LIB_ID, SUB_ID, { newPlanName: '%', newShiftName: 'Full Day', netPayableMinor: 50000, paymentMode: 'UPI', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A }), ManagerFinanceSubscriptionsNotFoundException);

    queries.length = 0;
    const dsUpg = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.manager_member_subscriptions') && sql.includes('FOR UPDATE')) return [locked];
      if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) return [{ id: MEM_ID, status: 'ACTIVE', phone: '9876543210', currency: 'INR', due_fee_minor_text: '0', seat_id: null, locker_id: null }];
      if (sql.includes('FROM public.admin_blacklist_entries')) return [];
      if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, name: 'Full Day' }];
      if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, name: 'Platinum', price_minor_text: '200000', duration_days: 30, currency: 'INR', status: 'ACTIVE', branch_applicability: 'ALL' }];
      return [sampleSqlRow()];
    });
    await repo.upgradeSubscription(dsUpg.manager, LIB_ID, SUB_ID, { newPlanName: 'Platinum', newShiftName: 'Full Day', netPayableMinor: 0, paymentMode: 'UPI', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    const shiftSql = queries.find((q) => q.sql.includes('FROM public.admin_shifts'))?.sql ?? '';
    assert.ok(shiftSql.includes('LOWER(name) = LOWER(') && shiftSql.includes('active = true') && !shiftSql.includes('ILIKE'));
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.admin_payments')), false);
    assert.deepEqual(queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events')).map((q) => q.params?.[2]), [MANAGER_SUBSCRIPTIONS_EVENTS.UPDATED]);
  });

  it('reports skipped missing/cross-branch IDs in bulkNotify (MG-P4-U19-B07)', async () => {
    const missingId = '99999999-9999-4999-8999-999999999999';
    const ds = makeDs((sql) => {
      if (sql.includes('FROM public.manager_member_subscriptions')) {
        return [{ subscription_id: SUB_ID, branch_id: BR_A, member_id: MEM_ID, end_date: '2026-12-31', name: 'Riya', phone: '9876543210', email: 'riya@example.com' }];
      }
      return [];
    });
    const res = await dispatchSubscriptionsBulkNotifyTx(ds.manager, LIB_ID, { channel: 'EMAIL', subscriptionIds: [SUB_ID, missingId] }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    assert.equal(res.queuedCount, 1);
    assert.equal(res.skippedCount, 1);
    assert.equal(res.skipped[0]?.subscriptionId, missingId);
  });

  it('includes shiftRatesMinor on plans and monthlyPriceMinor on shifts in listOptions (S14-B2)', async () => {
    const readRepo = new ManagerFinanceSubscriptionsReadRepository();
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_membership_plans')) {
          return [{
            id: PLAN_ID, name: 'Monthly', durationDays: 30, priceMinorText: '0',
            currency: 'INR', branchApplicability: 'ALL', shiftRatesMinor: { morning: 60000, fullday: 120000 },
          }];
        }
        if (sql.includes('FROM public.admin_shifts')) {
          return [{ id: SHIFT_ID, name: 'Morning', monthlyPriceMinorText: '60000' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const opts = await readRepo.listOptions(em, LIB_ID, BR_A);
    assert.deepEqual(opts.plans[0]?.shiftRatesMinor, { morning: 60000, fullday: 120000 });
    assert.equal(opts.shifts[0]?.monthlyPriceMinor, 60000);

    // runSubOp maps PG 23505 -> 409 Conflict and 22P02 -> 400 Validation
    await assert.rejects(
      () => runSubOp(async () => { throw Object.assign(new Error('dup'), { code: '23505' }); }),
      ManagerFinanceSubscriptionsConflictException,
    );
    await assert.rejects(
      () => runSubOp(async () => { throw Object.assign(new Error('bad uuid'), { driverError: { code: '22P02' } }); }),
      ManagerFinanceSubscriptionsValidationException,
    );
  });
});
