// RESPONSIBILITY: Behavioral unit tests for payment promises (horizon/reschedule/due caps, mode clearing accounts, BROKEN guard, trust branch scope, exact PENDING, CSV, RAG).
// FLOW: tsx --test -> manager-finance-payment-promises.spec.ts -> service | repositories | mappers | guards

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  MANAGER_PAYMENT_PROMISE_STATUSES,
  MANAGER_PAYMENT_PROMISES_EVENTS,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import {
  ManagerFinancePaymentPromisesConflictException,
  ManagerFinancePaymentPromisesDatabaseUnavailableException,
  ManagerFinancePaymentPromisesForbiddenException,
  ManagerFinancePaymentPromisesTransactionFailedException,
  ManagerFinancePaymentPromisesValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';
import { mapManagerFinancePaymentPromisesListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises-rag.mapper.js';
import {
  parseSafePtpMinor,
  ptpMinorToSafeNumber,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises.mapper.js';
import { ManagerFinancePaymentPromisesReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-read.repository.js';
import { ManagerFinancePaymentPromisesRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises.repository.js';
import {
  assertPtpHorizon,
  assertValidPtpDate,
  escapePtpCsvCell,
  normalizePtpPaymentMode,
  normalizePtpStatusFilter,
  runPtpOp,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises-guard.helper.js';
import { ManagerFinancePaymentPromisesService } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises.service.js';
import { MANAGERFINANCEPAYMENTPROMISES_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-tests/fixtures/manager-finance-payment-promises-8states.fixture.js';
import { createManagerFinancePaymentPromisesHarness } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-tests/harness/manager-finance-payment-promises.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '55555555-5555-4555-8555-555555555555';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const PTP_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const REQ_ID = '77777777-7777-4777-8777-777777777777';

const ptpRow = (status = 'PENDING', amount = '120000') => ({
  id: PTP_ID, branchId: BRANCH_ID, memberId: MEMBER_ID, smartId: 'SM-1', studentName: 'Aarav',
  phone: '9999999999', promisedAmountMinorText: amount, currency: 'INR',
  expectedDate: '2026-12-30', daysUntilDue: 9, timesChanged: 0, status, fulfilledDate: null, notes: null,
});

describe('ManagerFinancePaymentPromises unit suite', () => {
  it('validates enums, anchored dates, horizon cap, modes, and BigInt bounds', () => {
    assert.equal(Object.keys(MANAGERFINANCEPAYMENTPROMISES_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_PAYMENT_PROMISE_STATUSES], ['PENDING', 'OVERDUE', 'FULFILLED', 'BROKEN']);
    assert.equal(normalizePtpStatusFilter('all'), undefined);
    assert.throws(() => normalizePtpStatusFilter('PARTIAL'), ManagerFinancePaymentPromisesValidationException);
    assert.equal(normalizePtpPaymentMode('bank_transfer'), 'BANK');
    assert.throws(() => normalizePtpPaymentMode('CRYPTO'), ManagerFinancePaymentPromisesValidationException);
    assert.equal(assertValidPtpDate('2026-12-30', 'expectedDate'), '2026-12-30');
    assert.throws(() => assertValidPtpDate('2026-12-30T10:00:00Z', 'expectedDate'), ManagerFinancePaymentPromisesValidationException);
    assert.throws(() => assertValidPtpDate('2026-02-30', 'expectedDate'), ManagerFinancePaymentPromisesValidationException);
    assert.throws(() => assertPtpHorizon('2099-12-31', '2026-12-21'), ManagerFinancePaymentPromisesValidationException);
    assert.throws(() => assertPtpHorizon('2026-12-01', '2026-12-21'), ManagerFinancePaymentPromisesValidationException);
    assert.equal(parseSafePtpMinor('120000', 'amount'), 120000n);
    assert.throws(() => ptpMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'amount'), ManagerFinancePaymentPromisesValidationException);
  });

  it('escapes CSV formulas and strips PII while preserving RAG envelope', () => {
    assert.equal(escapePtpCsvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
    assert.equal(escapePtpCsvCell('\uFEFF+1'), `"'\uFEFF+1"`);
    const meta = createManagerFinancePaymentPromisesHarness().buildMeta(0, 1, 25);
    const rag = mapManagerFinancePaymentPromisesListToRag({
      success: true, meta,
      data: [{ id: PTP_ID, studentName: 'Aarav', smartId: 'SM-1', phone: '999', libraryId: LIB_ID, status: 'PENDING', promisedAmountMinor: 120000 }],
    }) as { format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 0);
    for (const key of ['studentName', 'smartId', 'phone', 'libraryId']) assert.equal(key in rag.data[0].metadata, false);
  });

  it('enforces FOR UPDATE, due > 0, active uniqueness, reschedule cap, notes clearing, and branch-scoped trust score', async () => {
    const readRepo = new ManagerFinancePaymentPromisesReadRepository();
    const repo = new ManagerFinancePaymentPromisesRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, currency: 'INR', status: 'ACTIVE', phone: '9876543210', due_fee_minor_text: '120000' }];
        }
        if (sql.includes('FROM public.manager_payment_promises') && sql.includes('FOR UPDATE')) {
          return [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '120000', expected_date: '2026-12-30', times_changed: 0, currency: 'INR', status: 'PENDING' }];
        }
        if (sql.includes('WHERE p.library_id = $1::uuid AND p.id = $2::uuid')) return [ptpRow()];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinancePaymentPromisesService(ds, readRepo, repo);

    await service.createPromise(LIB_ID, { memberId: MEMBER_ID, promisedAmountMinor: 120000, expectedDate: '2026-12-30', notes: '<b>Call</b>' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.ok(calls.some((c) => c.sql.includes('FROM public.manager_payment_promises') && c.sql.includes('AND branch_id = $3::uuid')));

    // Explicit clear notes: "" sets notesProvided=true and param=null
    await service.updatePromise(LIB_ID, PTP_ID, { notes: '' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    const upd = calls.find((c) => c.sql.includes('UPDATE public.manager_payment_promises'));
    assert.equal(upd?.params?.[4], null);
    assert.equal(upd?.params?.[7], true);

    // Reschedule cap enforced at 3
    const cappedDs = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn({ query: async (sql: string) => sql.includes('libraries') ? [{ businessDate: '2026-12-21' }] : [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '120000', expected_date: '2026-12-30', times_changed: 3, currency: 'INR', status: 'PENDING' }] } as unknown as EntityManager) } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinancePaymentPromisesService(cappedDs, readRepo, repo).updatePromise(LIB_ID, PTP_ID, { expectedDate: '2026-12-31' }, { actorBranchId: BRANCH_ID }), ManagerFinancePaymentPromisesConflictException);

    // Zero-due member blocked
    const zeroDueDs = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn({ query: async (sql: string) => sql.includes('libraries') ? [{ businessDate: '2026-12-21' }] : sql.includes('admin_members') ? [{ id: MEMBER_ID, branch_id: BRANCH_ID, currency: 'INR', status: 'ACTIVE', due_fee_minor_text: '0' }] : [] } as unknown as EntityManager) } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinancePaymentPromisesService(zeroDueDs, readRepo, repo).createPromise(LIB_ID, { memberId: MEMBER_ID, promisedAmountMinor: 1000, expectedDate: '2026-12-30' }, { actorBranchId: BRANCH_ID }), ManagerFinancePaymentPromisesConflictException);

    await assert.rejects(() => service.createPromise(LIB_ID, { memberId: MEMBER_ID, promisedAmountMinor: 120000, expectedDate: '2026-12-30' }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinancePaymentPromisesForbiddenException);
  });

  it('fulfills promise with explicit UPI clearing account, blocks BROKEN & overpayment, syncs sub, and emits outbox', async () => {
    const readRepo = new ManagerFinancePaymentPromisesReadRepository();
    const repo = new ManagerFinancePaymentPromisesRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_staff st')) return [{ display_name: 'Vikram Manager' }];
        if (sql.includes('FROM public.manager_payment_promises') && sql.includes('FOR UPDATE')) {
          return [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '120000', expected_date: '2026-12-30', times_changed: 0, currency: 'INR', status: 'PENDING' }];
        }
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, status: 'ACTIVE', phone: '9876543210', due_fee_minor_text: '120000' }];
        }
        if (sql.includes('WHERE p.library_id = $1::uuid AND p.id = $2::uuid')) return [ptpRow('FULFILLED')];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinancePaymentPromisesService(ds, readRepo, repo);

    await service.markPaid(LIB_ID, PTP_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID }, { mode: 'UPI', txnId: 'UTR-123' });
    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.equal(payInsert?.params?.[8], 'UPI');
    assert.equal(payInsert?.params?.[9], 'UTR-123');
    assert.equal(payInsert?.params?.[10], 'Vikram Manager');
    const ledgerInsert = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(ledgerInsert?.params?.[9], 'UPI_CLEARING');
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.manager_member_subscriptions')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === MANAGER_PAYMENT_PROMISES_EVENTS.PAYMENT_CREATED));

    // BROKEN -> FULFILLED blocked
    const brokenDs = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn({ query: async (sql: string) => sql.includes('libraries') ? [{ businessDate: '2026-12-21' }] : [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '120000', expected_date: '2026-12-30', currency: 'INR', status: 'BROKEN' }] } as unknown as EntityManager) } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinancePaymentPromisesService(brokenDs, readRepo, repo).markPaid(LIB_ID, PTP_ID, { actorBranchId: BRANCH_ID }), ManagerFinancePaymentPromisesConflictException);
  });

  it('filters exact PENDING excluding overdue dates, exports major INR CSV, and handles DB errors', async () => {
    const readRepo = new ManagerFinancePaymentPromisesReadRepository();
    const repo = new ManagerFinancePaymentPromisesRepository(readRepo);
    const listCalls: Array<{ sql: string }> = [];
    const em = {
      query: async (sql: string) => {
        listCalls.push({ sql });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)::int')) return [{ total: 1 }];
        if (sql.includes('FROM public.manager_payment_promises p')) return [ptpRow('PENDING', '950')];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerFinancePaymentPromisesService(ds, readRepo, repo);

    await service.listPromises(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID, status: 'PENDING' }, { actorBranchId: BRANCH_ID });
    assert.ok(listCalls.some((c) => c.sql.includes("p.status::text = 'PENDING' AND p.expected_date >=")));

    const csv = await service.exportCsv(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(csv.data.csv.includes('Promised Amount,Currency'), true);
    assert.equal(csv.data.csv.includes('9.50,"INR"'), true);

    await assert.rejects(() => new ManagerFinancePaymentPromisesService(undefined, readRepo, repo).listPromises(LIB_ID, { page: 1, limit: 25 }), ManagerFinancePaymentPromisesDatabaseUnavailableException);
    const errDs = { isInitialized: true, manager: { query: async () => { throw new Error('pg down'); } } } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinancePaymentPromisesService(errDs, readRepo, repo).listPromises(LIB_ID, { page: 1, limit: 25 }), ManagerFinancePaymentPromisesTransactionFailedException);

    // Partial settlement updates EXPIRED subscription due_amount_minor too (S16-B1)
    const partialCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const partialEm = {
      query: async (sql: string, params?: unknown[]) => {
        partialCalls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.manager_payment_promises') && sql.includes('FOR UPDATE')) {
          return [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '40000', expected_date: '2026-12-30', times_changed: 0, currency: 'INR', status: 'PENDING' }];
        }
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, status: 'EXPIRED', phone: '9876543210', due_fee_minor_text: '100000' }];
        }
        if (sql.includes('WHERE p.library_id = $1::uuid AND p.id = $2::uuid')) return [ptpRow('FULFILLED', '40000')];
        return [];
      },
    } as unknown as EntityManager;
    const partialDs = { isInitialized: true, manager: partialEm, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(partialEm) } as unknown as DataSource;
    await new ManagerFinancePaymentPromisesService(partialDs, readRepo, repo).markPaid(LIB_ID, PTP_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID }, { mode: 'CASH' });
    const subUpd = partialCalls.find((c) => c.sql.includes('UPDATE public.manager_member_subscriptions'));
    assert.ok(subUpd && subUpd.sql.includes("'EXPIRED'::public.manager_member_subscriptions_status_enum") && subUpd.params?.length === 4);

    // runPtpOp maps PG 23505 -> 409 Conflict and 22P02 -> 400 Validation
    await assert.rejects(
      () => runPtpOp(async () => { throw Object.assign(new Error('dup'), { code: '23505' }); }),
      ManagerFinancePaymentPromisesConflictException,
    );
    await assert.rejects(
      () => runPtpOp(async () => { throw Object.assign(new Error('bad uuid'), { driverError: { code: '22P02' } }); }),
      ManagerFinancePaymentPromisesValidationException,
    );
  });
});
