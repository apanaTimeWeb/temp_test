// RESPONSIBILITY: Behavioral unit tests for payment promises (enums, BigInt, dates, RBAC, state guards, CSV, RAG, audit+outbox).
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
  assertValidPtpDate,
  escapePtpCsvCell,
  normalizePtpStatusFilter,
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
  it('validates live PG status enum, calendar dates, and BigInt minor-unit bounds', () => {
    assert.equal(Object.keys(MANAGERFINANCEPAYMENTPROMISES_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_PAYMENT_PROMISE_STATUSES], ['PENDING', 'OVERDUE', 'FULFILLED', 'BROKEN']);
    assert.equal(normalizePtpStatusFilter('all'), undefined);
    assert.throws(() => normalizePtpStatusFilter('PARTIAL'), ManagerFinancePaymentPromisesValidationException);
    assert.equal(assertValidPtpDate('2026-12-30', 'expectedDate'), '2026-12-30');
    assert.throws(() => assertValidPtpDate('2026-02-30', 'expectedDate'), ManagerFinancePaymentPromisesValidationException);
    assert.equal(parseSafePtpMinor('120000', 'amount'), 120000n);
    assert.throws(() => parseSafePtpMinor('12.3', 'amount'), ManagerFinancePaymentPromisesValidationException);
    assert.throws(() => ptpMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'amount'), ManagerFinancePaymentPromisesValidationException);
  });

  it('escapes CSV formulas and strips PII while preserving RAG envelope', () => {
    assert.equal(escapePtpCsvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
    assert.equal(escapePtpCsvCell('  =CMD()'), `"'  =CMD()"`);
    assert.equal(escapePtpCsvCell('\uFEFF+1'), `"'\uFEFF+1"`);
    const meta = createManagerFinancePaymentPromisesHarness().buildMeta(0, 1, 25);
    assert.equal(meta.totalPages, 0);
    const rag = mapManagerFinancePaymentPromisesListToRag({
      success: true, meta,
      data: [{ id: PTP_ID, studentName: 'Aarav', smartId: 'SM-1', phone: '999', libraryId: LIB_ID, status: 'PENDING', promisedAmountMinor: 120000 }],
    }) as { format: string; meta: { totalPages: number }; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 0);
    assert.equal(rag.data[0].source, 'manager-finance-payment-promises');
    for (const key of ['studentName', 'smartId', 'phone', 'libraryId']) assert.equal(key in rag.data[0].metadata, false);
    assert.equal(rag.data[0].metadata.promisedAmountMinor, 120000);
  });

  it('creates and updates promises with tenant date, enum cast, audit_logs, and blocks FULFILLED/BROKEN/cross-branch', async () => {
    const readRepo = new ManagerFinancePaymentPromisesReadRepository();
    const repo = new ManagerFinancePaymentPromisesRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_members') && !sql.includes('JOIN')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, currency: 'INR' }];
        }
        if (sql.includes('FOR UPDATE')) {
          return [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '120000', expected_date: '2026-12-30', currency: 'INR', status: 'PENDING' }];
        }
        if (sql.includes('WHERE p.library_id = $1::uuid AND p.id = $2::uuid')) return [ptpRow()];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinancePaymentPromisesService(ds, readRepo, repo);

    const created = await service.createPromise(LIB_ID, { memberId: MEMBER_ID, promisedAmountMinor: 120000, expectedDate: '2026-12-30', notes: '<b>Call</b>' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(created.data.promisedAmountMinor, 120000);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.manager_payment_promises') && c.sql.includes('::public.manager_payment_promises_status_enum')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[3] === 'FINANCE_PTP_CREATED'));

    await service.updatePromise(LIB_ID, PTP_ID, { expectedDate: '2026-12-31' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    const upd = calls.find((c) => c.sql.includes('UPDATE public.manager_payment_promises'));
    assert.equal(upd?.params?.[5], 1);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events')), false);

    await assert.rejects(() => service.createPromise(LIB_ID, { memberId: MEMBER_ID, promisedAmountMinor: 120000, expectedDate: '2026-12-30' }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinancePaymentPromisesForbiddenException);
    const brokenDs = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn({ query: async (sql: string) => sql.includes('libraries') ? [{ businessDate: '2026-12-21' }] : [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '120000', expected_date: '2026-12-30', currency: 'INR', status: 'BROKEN' }] } as unknown as EntityManager) } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinancePaymentPromisesService(brokenDs, readRepo, repo).updatePromise(LIB_ID, PTP_ID, { expectedDate: '2026-12-31' }), ManagerFinancePaymentPromisesConflictException);
  });

  it('fulfills promise atomically with enum casts, revision bump, JWT received_by, audit_logs, and FINANCE.PAYMENT.CREATED outbox', async () => {
    const readRepo = new ManagerFinancePaymentPromisesReadRepository();
    const repo = new ManagerFinancePaymentPromisesRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) {
          return [{ id: PTP_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, promised_amount_minor_text: '120000', expected_date: '2026-12-30', currency: 'INR', status: 'PENDING' }];
        }
        if (sql.includes('WHERE p.library_id = $1::uuid AND p.id = $2::uuid')) return [ptpRow('FULFILLED')];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinancePaymentPromisesService(ds, readRepo, repo);

    const res = await service.markPaid(LIB_ID, PTP_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(res.data.status, 'FULFILLED');
    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.ok(payInsert?.sql.includes('::public.admin_payments_mode_enum'));
    assert.match(String(payInsert?.params?.[3]), /^RCP-PTP-20261221-[0-9A-F]{6}$/);
    assert.equal(payInsert?.params?.[8], ACTOR_ID);

    const memUpd = calls.find((c) => c.sql.includes('UPDATE public.admin_members'));
    assert.ok(memUpd?.sql.includes('revision = revision + 1'));
    assert.ok(memUpd?.sql.includes('::public.admin_members_fee_status_enum'));

    const ledgerInsert = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(ledgerInsert);
    assert.match(ledgerInsert.sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(ledgerInsert.sql.includes("'PAYMENT'"));
    assert.equal(ledgerInsert.params?.[6], BRANCH_ID);
    assert.equal(ledgerInsert.params?.[7], payInsert?.params?.[0]);
    assert.equal(ledgerInsert.params?.[8], '2026-12-21');

    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params?.[2], MANAGER_PAYMENT_PROMISES_EVENTS.PAYMENT_CREATED);
    assert.equal(calls.some((c) => c.sql.includes('CURRENT_DATE')), false);
  });

  it('returns empty totalPages=0 PaginationMeta, formula-safe CSV, and typed DB errors', async () => {
    const readRepo = new ManagerFinancePaymentPromisesReadRepository();
    const repo = new ManagerFinancePaymentPromisesRepository(readRepo);
    const countCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        if (sql.includes('COUNT(*)::int')) {
          countCalls.push({ sql, params });
          return [{ total: 0 }];
        }
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerFinancePaymentPromisesService(ds, readRepo, repo);
    const res = await service.listPromises(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(res.meta?.totalPages, 0);
    assert.equal(res.meta?.hasNextPage, false);
    assert.equal(countCalls[0]?.params?.length, 2); // libraryId + branchId only (prevents PG 42P18)

    const csv = await service.exportCsv(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(csv.data.filename, 'manager-payment-promises-2026-12-21.csv');
    assert.equal(csv.data.count, 0);

    await assert.rejects(() => new ManagerFinancePaymentPromisesService(undefined, readRepo, repo).listPromises(LIB_ID, { page: 1, limit: 25 }), ManagerFinancePaymentPromisesDatabaseUnavailableException);
    const errDs = { isInitialized: true, manager: { query: async () => { throw new Error('pg down'); } } } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinancePaymentPromisesService(errDs, readRepo, repo).listPromises(LIB_ID, { page: 1, limit: 25 }), ManagerFinancePaymentPromisesTransactionFailedException);
  });
});
