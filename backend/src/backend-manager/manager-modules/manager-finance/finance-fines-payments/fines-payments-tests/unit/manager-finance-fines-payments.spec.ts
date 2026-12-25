// RESPONSIBILITY: Behavioral unit tests for fines & payments (live PG enums, BigInt, partial waive/collect, RBAC, CSV, RAG, audit+outbox).
// FLOW: tsx --test -> manager-finance-fines-payments.spec.ts -> service | repositories | mappers | guards

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  MANAGER_FINES_PAYMENT_MODES,
  MANAGER_FINES_PAYMENTS_EVENTS,
  MANAGER_FINES_STATUSES,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import {
  ManagerFinanceFinesPaymentsConflictException,
  ManagerFinanceFinesPaymentsDatabaseUnavailableException,
  ManagerFinanceFinesPaymentsForbiddenException,
  ManagerFinanceFinesPaymentsTransactionFailedException,
  ManagerFinanceFinesPaymentsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';
import { mapManagerFinanceFinesPaymentsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments-rag.mapper.js';
import {
  fineMinorToSafeNumber,
  parseSafeFineMinor,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments.mapper.js';
import { ManagerFinanceFinesPaymentsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-read.repository.js';
import { ManagerFinanceFinesPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments.repository.js';
import {
  escapeFinesCsvCell,
  normalizeFinePaymentMode,
  normalizeFineStatusFilter,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-services/manager-finance-fines-payments-guard.helper.js';
import { ManagerFinanceFinesPaymentsService } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-services/manager-finance-fines-payments.service.js';
import { MANAGERFINANCEFINESPAYMENTS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-tests/fixtures/manager-finance-fines-payments-8states.fixture.js';
import { createManagerFinanceFinesPaymentsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-tests/harness/manager-finance-fines-payments.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '55555555-5555-4555-8555-555555555555';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const FINE_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const REQ_ID = '77777777-7777-4777-8777-777777777777';

const fineRow = (status = 'PENDING', amountMinorText = '50000', waivedMinorText = '0') => ({
  id: FINE_ID, branchId: BRANCH_ID, memberId: MEMBER_ID, smartId: 'SM-1', studentName: 'Aarav',
  phone: '9999999999', email: 'a@example.com', planName: 'Gold', paymentId: null, receiptNumber: null,
  txnId: null, paymentMode: null, collectedBy: null, fineType: 'LATE_FEE',
  amountMinorText, waivedMinorText, currency: 'INR', daysOverdue: 4, dueDate: '2026-12-17',
  waiveReason: null, status, paidAt: null,
});

describe('ManagerFinanceFinesPayments unit suite', () => {
  it('enforces live PG enums, mode alias, allows PARTIAL, rejects CHEQUE, and guards BigInt parsing', () => {
    assert.equal(Object.keys(MANAGERFINANCEFINESPAYMENTS_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_FINES_STATUSES], ['PENDING', 'PARTIAL', 'PAID', 'WAIVED', 'OVERDUE']);
    assert.deepEqual([...MANAGER_FINES_PAYMENT_MODES], ['CASH', 'UPI', 'CARD', 'BANK']);
    assert.equal(normalizeFineStatusFilter('all'), undefined);
    assert.equal(normalizeFineStatusFilter('PARTIAL'), 'PARTIAL');
    assert.throws(() => normalizeFineStatusFilter('UNKNOWN_STATUS'), ManagerFinanceFinesPaymentsValidationException);
    assert.equal(normalizeFinePaymentMode('bank_transfer'), 'BANK');
    assert.throws(() => normalizeFinePaymentMode('CHEQUE'), ManagerFinanceFinesPaymentsValidationException);
    assert.equal(parseSafeFineMinor('50000', 'amountMinor'), 50000n);
    assert.throws(() => parseSafeFineMinor('10.5', 'amountMinor'), ManagerFinanceFinesPaymentsValidationException);
    assert.throws(() => fineMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'amountMinor'), ManagerFinanceFinesPaymentsValidationException);
  });

  it('escapes formula-injection CSV cells and strips PII while preserving RAG envelope', () => {
    assert.equal(escapeFinesCsvCell('=CMD()'), `"'=CMD()"`);
    assert.equal(escapeFinesCsvCell('+1+1'), `"'+1+1"`);
    assert.equal(escapeFinesCsvCell('  =CMD()'), `"'  =CMD()"`);
    const meta = createManagerFinanceFinesPaymentsHarness().buildMeta(25, 1, 25);
    const rag = mapManagerFinanceFinesPaymentsListToRag({
      success: true, meta,
      data: [{ id: FINE_ID, studentName: 'Aarav', smartId: 'SM-1', phone: '999', email: 'a@b.c', libraryId: LIB_ID, fineType: 'LATE_FEE', amountMinor: 50000 }],
    }) as { format: string; meta: { total: number }; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.total, 25);
    assert.equal(rag.data[0].source, 'manager-finance-fines-payments');
    for (const key of ['studentName', 'smartId', 'phone', 'email', 'libraryId']) assert.equal(key in rag.data[0].metadata, false);
    assert.equal(rag.data[0].metadata.amountMinor, 50000);
  });

  it('partial waive keeps live PG status (never PARTIAL), rejects settled/cross-branch, and writes audit_logs without unregistered event', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FOR UPDATE')) {
          return [{ id: FINE_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, amount_minor_text: '50000', waived_minor_text: '0', currency: 'INR', status: 'OVERDUE' }];
        }
        if (sql.includes('WHERE f.library_id = $1::uuid AND f.id = $2::uuid')) return [fineRow('PARTIAL', '50000', '20000')];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceFinesPaymentsService(ds, readRepo, repo);

    const waived = await service.waiveFine(LIB_ID, FINE_ID, { waiveAmountMinor: 20000, reason: '  <b>Late slip</b>  ' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(waived.data.status, 'PARTIAL');
    const upd = calls.find((c) => c.sql.includes('UPDATE public.manager_fines'));
    assert.ok(upd?.sql.includes('::public.manager_fines_status_enum'));
    assert.equal(upd?.sql.includes('revision'), false);
    assert.equal(upd?.params?.[3], 'Late slip');
    assert.equal(upd?.params?.[4], 'PARTIAL');
    const audit = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(audit);
    assert.equal(audit.params?.length, 10);
    assert.equal(audit.params?.[3], 'FINANCE_FINE_WAIVED');
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events')), false);

    await assert.rejects(() => service.waiveFine(LIB_ID, FINE_ID, { reason: 'x' }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinanceFinesPaymentsForbiddenException);
    const paidDs = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn({ query: async () => [{ id: FINE_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, amount_minor_text: '50000', waived_minor_text: '0', currency: 'INR', status: 'PAID' }] } as unknown as EntityManager) } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinanceFinesPaymentsService(paidDs, readRepo, repo).waiveFine(LIB_ID, FINE_ID, { reason: 'dup' }), ManagerFinanceFinesPaymentsConflictException);
  });

  it('collects fine atomically with BANK_TRANSFER->BANK, JWT received_by, enum casts, audit_logs, and FINANCE.PAYMENT.CREATED outbox', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) {
          return [{ id: FINE_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, amount_minor_text: '50000', waived_minor_text: '10000', currency: 'INR', status: 'PENDING' }];
        }
        if (sql.includes('WHERE f.library_id = $1::uuid AND f.id = $2::uuid')) return [fineRow('PAID', '50000', '10000')];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceFinesPaymentsService(ds, readRepo, repo);

    const res = await service.collectFine(LIB_ID, FINE_ID, { mode: 'BANK_TRANSFER' as 'BANK', receivedBy: 'Spoofed' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(res.data.status, 'PAID');
    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.ok(payInsert?.sql.includes('::public.admin_payments_mode_enum'));
    assert.match(String(payInsert?.params?.[3]), /^RCP-FINE-20261221-[0-9A-F]{6}$/);
    assert.equal(payInsert?.params?.[6], '40000');
    assert.equal(payInsert?.params?.[8], 'BANK');
    assert.equal(payInsert?.params?.[10], ACTOR_ID);

    const ledgerInsert = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(ledgerInsert);
    assert.match(ledgerInsert.sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(ledgerInsert.sql.includes("'FINE_PAYMENT'"));
    assert.equal(ledgerInsert.params?.[7], BRANCH_ID);
    assert.equal(ledgerInsert.params?.[8], payInsert?.params?.[0]);
    assert.equal(ledgerInsert.params?.[9], '2026-12-21');

    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params?.[2], MANAGER_FINES_PAYMENTS_EVENTS.PAYMENT_CREATED);
  });

  it('propagates PaginationMeta, bounded formula-safe CSV export, and typed DB errors', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)::int')) return [{ total: 1 }];
        if (sql.includes('FROM public.manager_fines f')) return [{ ...fineRow(), studentName: '=FormulaName' }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerFinanceFinesPaymentsService(ds, readRepo, repo);

    const list = await service.listFines(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(list.meta?.total, 1);
    const csv = await service.exportCsv(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(csv.data.filename, 'manager-fines-2026-12-21.csv');
    assert.equal(csv.data.csv.includes(`"'=FormulaName"`), true);

    await assert.rejects(() => new ManagerFinanceFinesPaymentsService(undefined, readRepo, repo).listFines(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceFinesPaymentsDatabaseUnavailableException);
    const errDs = { isInitialized: true, manager: { query: async () => { throw new Error('pg down'); } } } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinanceFinesPaymentsService(errDs, readRepo, repo).listFines(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceFinesPaymentsTransactionFailedException);
  });
});
