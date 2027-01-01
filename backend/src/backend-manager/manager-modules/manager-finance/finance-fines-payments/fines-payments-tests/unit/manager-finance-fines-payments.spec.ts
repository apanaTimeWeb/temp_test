// RESPONSIBILITY: Behavioral unit tests for fines & payments (paid_minor, overpayment/overwaive 400, revision bump, join table, paginated ledger, RBAC, CSV, RAG).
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

const fineRow = (status = 'PENDING', amountMinorText = '50000', waivedMinorText = '0', paidMinorText = '0') => ({
  id: FINE_ID, branchId: BRANCH_ID, memberId: MEMBER_ID, smartId: 'SM-1', studentName: 'Aarav',
  phone: '9999999999', email: 'a@example.com', planName: 'Gold', paymentId: null, receiptNumber: null,
  txnId: null, paymentMode: null, collectedBy: null, fineType: 'LATE_FEE',
  amountMinorText, waivedMinorText, paidMinorText, currency: 'INR', daysOverdue: 4, dueDate: '2026-12-17',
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
    for (const key of ['studentName', 'smartId', 'phone', 'email', 'libraryId']) assert.equal(key in rag.data[0].metadata, false);
    assert.equal(rag.data[0].metadata.amountMinor, 50000);
  });

  it('partial waive respects paid_minor, rejects 0/over-waive, bumps revision, and writes parameterized audit_logs', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FOR UPDATE')) {
          return [{ id: FINE_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, amount_minor_text: '50000', waived_minor_text: '0', paid_minor_text: '20000', currency: 'INR', status: 'PARTIAL' }];
        }
        if (sql.includes('WHERE f.library_id = $1::uuid AND f.id = $2::uuid')) return [fineRow('WAIVED', '50000', '30000', '20000')];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceFinesPaymentsService(ds, readRepo, repo);

    await assert.rejects(() => service.waiveFine(LIB_ID, FINE_ID, { waiveAmountMinor: 0, reason: 'zero' }, { actorBranchId: BRANCH_ID }), ManagerFinanceFinesPaymentsValidationException);
    await assert.rejects(() => service.waiveFine(LIB_ID, FINE_ID, { waiveAmountMinor: 40000, reason: 'too much' }, { actorBranchId: BRANCH_ID }), ManagerFinanceFinesPaymentsValidationException);

    const waived = await service.waiveFine(LIB_ID, FINE_ID, { waiveAmountMinor: 30000, reason: '  <b>Remaining waived</b>  ' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(waived.data.status, 'WAIVED');
    assert.equal(waived.data.paidMinor, 20000);
    const upd = calls.find((c) => c.sql.includes('UPDATE public.manager_fines'));
    assert.ok(upd?.sql.includes('revision = revision + 1'));
    assert.equal(upd?.params?.[3], 'Remaining waived');
    assert.equal(upd?.params?.[4], 'WAIVED');
    const audit = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.equal(audit?.params?.length, 11);
    assert.equal(audit?.params?.[10], 'manager_fines');

    await assert.rejects(() => service.waiveFine(LIB_ID, FINE_ID, { reason: 'x' }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinanceFinesPaymentsForbiddenException);
    const paidDs = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn({ query: async () => [{ id: FINE_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, amount_minor_text: '50000', waived_minor_text: '0', paid_minor_text: '50000', currency: 'INR', status: 'PAID' }] } as unknown as EntityManager) } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinanceFinesPaymentsService(paidDs, readRepo, repo).waiveFine(LIB_ID, FINE_ID, { reason: 'dup' }), ManagerFinanceFinesPaymentsConflictException);
  });

  it('collects partial fine tracking paid_minor, join table, strict overpayment 400, revision bump, and JWT received_by', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) {
          return [{ id: FINE_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, amount_minor_text: '50000', waived_minor_text: '10000', paid_minor_text: '20000', currency: 'INR', status: 'PARTIAL' }];
        }
        if (sql.includes('WHERE f.library_id = $1::uuid AND f.id = $2::uuid')) return [fineRow('PAID', '50000', '10000', '40000')];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceFinesPaymentsService(ds, readRepo, repo);

    await assert.rejects(
      () => service.collectFine(LIB_ID, FINE_ID, { mode: 'UPI', amountPaidMinor: 25000 }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID }),
      ManagerFinanceFinesPaymentsValidationException,
    );

    calls.length = 0;
    const res = await service.collectFine(LIB_ID, FINE_ID, { mode: 'BANK_TRANSFER' as 'BANK', amountPaidMinor: 20000, receivedBy: 'Spoofed' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(res.data.status, 'PAID');
    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.equal(payInsert?.params?.[6], '20000');
    assert.equal(payInsert?.params?.[8], 'BANK');
    assert.equal(payInsert?.params?.[10], 'Front Desk');

    const joinInsert = calls.find((c) => c.sql.includes('INSERT INTO public.manager_fine_payments'));
    assert.ok(joinInsert);
    assert.equal(joinInsert.params?.[5], '20000');

    const fineUpd = calls.find((c) => c.sql.includes('UPDATE public.manager_fines'));
    assert.ok(fineUpd?.sql.includes('paid_minor = COALESCE(paid_minor, 0) + $5::bigint'));
    assert.ok(fineUpd?.sql.includes('COALESCE(payment_id, $3::uuid)'));
    assert.ok(fineUpd?.sql.includes('revision = revision + 1'));

    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params?.[2], MANAGER_FINES_PAYMENTS_EVENTS.PAYMENT_CREATED);
  });

  it('paginates payments ledger with branch_id join, currency, email, safe BigInt math, CSV export, and typed DB errors', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const ledgerCalls: Array<{ sql: string }> = [];
    const em = {
      query: async (sql: string) => {
        ledgerCalls.push({ sql });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)::int')) return [{ total: 1 }];
        if (sql.includes('FROM public.admin_payments p')) {
          return [{ id: FINE_ID, receiptNumber: 'RCP-1', txnId: 'TXN-1', memberName: 'Aarav', smartId: 'SM-1', phone: '9876543210', email: 'aarav@example.com', amountMinorText: '0', lateFeeMinorText: '30000', currency: 'INR', mode: 'UPI', status: 'PAID', paymentDate: '2026-12-21', receivedBy: ACTOR_ID, remark: 'Fine' }];
        }
        if (sql.includes('FROM public.manager_fines f')) return [{ ...fineRow(), studentName: '=FormulaName' }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerFinanceFinesPaymentsService(ds, readRepo, repo);

    const ledger = await service.listPaymentsLedger(LIB_ID, { page: 2, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(ledger.meta?.total, 1);
    assert.equal(ledger.data[0].currency, 'INR');
    assert.equal(ledger.data[0].email, 'aarav@example.com');
    assert.equal(ledger.data[0].lateFeeMinor, 30000);
    assert.ok(ledgerCalls.some((c) => c.sql.includes('m.branch_id = p.branch_id')));

    const csv = await service.exportCsv(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(csv.data.filename, 'manager-fines-2026-12-21.csv');
    assert.equal(csv.data.csv.includes('Paid (INR),Waived (INR),Remaining (INR)'), true);
    assert.equal(csv.data.csv.includes(`"'=FormulaName"`), true);

    await assert.rejects(() => new ManagerFinanceFinesPaymentsService(undefined, readRepo, repo).listFines(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceFinesPaymentsDatabaseUnavailableException);
    const errDs = { isInitialized: true, manager: { query: async () => { throw new Error('pg down'); } } } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinanceFinesPaymentsService(errDs, readRepo, repo).listFines(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceFinesPaymentsTransactionFailedException);
  });

  it('creates manual fine, lists member candidates, and persists addToRenewal with branch/status guards', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-27' }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, currency: 'INR', status: 'ACTIVE' }];
        }
        if (sql.includes('FROM public.admin_members') && sql.includes('LIMIT 200')) {
          return [{ id: MEMBER_ID, name: 'Aarav', smartId: 'SM-1', status: 'ACTIVE' }];
        }
        if (sql.includes('FROM public.manager_fines') && sql.includes('FOR UPDATE')) {
          return [{ id: FINE_ID, branch_id: BRANCH_ID, member_id: MEMBER_ID, amount_minor_text: '50000', waived_minor_text: '0', paid_minor_text: '0', currency: 'INR', status: 'PENDING' }];
        }
        if (sql.includes('WHERE f.library_id = $1::uuid AND f.id = $2::uuid')) return [{ ...fineRow('PENDING'), addToRenewal: true }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceFinesPaymentsService(ds, readRepo, repo);

    const candidates = await service.listMemberCandidates(LIB_ID, { branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(candidates.data.length, 1);

    const created = await service.createFine(LIB_ID, { memberId: MEMBER_ID, fineType: 'LOST_KEY', amountMinor: 25000, reason: 'Locker key lost' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER' });
    assert.equal(created.statusCode, 201);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.manager_fines') && c.params?.[4] === 'LOST_KEY'));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[3] === 'FINANCE_FINE_CREATED'));

    const flagged = await service.setAddToRenewal(LIB_ID, FINE_ID, { addToRenewal: true }, { actorBranchId: BRANCH_ID });
    assert.equal(flagged.data.addToRenewal, true);
    assert.ok(calls.some((c) => c.sql.includes('SET add_to_renewal = $3::boolean')));

    await assert.rejects(() => service.setAddToRenewal(LIB_ID, FINE_ID, { addToRenewal: true }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinanceFinesPaymentsForbiddenException);
  });

  it('computes full-scope time-horizon KPIs & tab counts with BigInt minor units', async () => {
    const readRepo = new ManagerFinanceFinesPaymentsReadRepository();
    const repo = new ManagerFinanceFinesPaymentsRepository(readRepo);
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-27' }];
        if (sql.includes('AS "totalPending"')) {
          return [{ totalPending: '125000', overdue: '50000', lostKey: '45000', damage: '30000', pendingCount: 4, partiallyPaidCount: 2 }];
        }
        if (sql.includes('AS "paidCount"')) return [{ paidCount: 9 }];
        if (sql.includes('AS "receiptsCount"')) return [{ collected: '275000', receiptsCount: 15 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const kpis = await new ManagerFinanceFinesPaymentsService(ds, readRepo, repo).getKpis(
      LIB_ID,
      { branchId: BRANCH_ID, timeHorizon: 'this_month' },
      { actorBranchId: BRANCH_ID },
    );
    assert.equal(kpis.data.todaysCollectionMinor, 275000);
    assert.equal(kpis.data.totalPendingFinesMinor, 125000);
    assert.equal(kpis.data.overdueFinesMinor, 50000);
    assert.equal(kpis.data.lostKeyChargesMinor, 45000);
    assert.equal(kpis.data.damageChargesMinor, 30000);
    assert.equal(kpis.data.pendingCount, 4);
    assert.equal(kpis.data.partiallyPaidCount, 2);
    assert.equal(kpis.data.paidCount, 9);
    assert.equal(kpis.data.receiptsCount, 15);
  });
});
