// RESPONSIBILITY: Behavioral unit tests for manager-finance-security-deposits (live enums, BigInt, CSV, RAG, RBAC, tx, errors).
// FLOW: npx tsx --test -> service / readRepo / writeRepo / mappers / guards / exceptions

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  MANAGER_DEPOSIT_STATUSES,
  MANAGER_SECURITY_DEPOSITS_EVENTS,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import {
  ManagerFinanceSecurityDepositsConflictException,
  ManagerFinanceSecurityDepositsDatabaseUnavailableException,
  ManagerFinanceSecurityDepositsForbiddenException,
  ManagerFinanceSecurityDepositsNotFoundException,
  ManagerFinanceSecurityDepositsTransactionFailedException,
  ManagerFinanceSecurityDepositsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';
import { mapManagerFinanceSecurityDepositsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits-rag.mapper.js';
import {
  depositMinorToSafeNumber,
  ManagerFinanceSecurityDepositsMapper,
  parseSafeDepositMinor,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits.mapper.js';
import { ManagerFinanceSecurityDepositsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-read.repository.js';
import { ManagerFinanceSecurityDepositsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits.repository.js';
import {
  escapeDepositsCsvCell,
  normalizeDepositRefundMode,
  normalizeDepositStatusFilter,
  runDepositsOp,
  sanitizeDepositsText,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits-guard.helper.js';
import { ManagerFinanceSecurityDepositsService } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits.service.js';
import { MANAGERFINANCESECURITYDEPOSITS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-tests/fixtures/manager-finance-security-deposits-8states.fixture.js';
import { createManagerFinanceSecurityDepositsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-tests/harness/manager-finance-security-deposits.harness.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BR_A = '22222222-2222-4222-8222-222222222222';
const BR_B = '33333333-3333-4333-8333-333333333333';
const DEP_ID = '44444444-4444-4444-8444-444444444444';
const MEM_ID = '55555555-5555-4555-8555-555555555555';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';

function sampleSqlRow(overrides: Record<string, unknown> = {}) {
  return {
    id: DEP_ID, branchId: BR_A, memberId: MEM_ID, smartId: 'SM-001', studentName: 'Aarav',
    depositAmountMinorText: '100000', deductionAmountMinorText: '20000', currency: 'INR',
    collectedBy: 'Staff', deductionReason: null, collectedDate: '2026-12-01', refundedDate: null,
    seatCode: 'A-10', status: 'HELD', ...overrides,
  };
}

function makeDs(handler: (sql: string, params?: unknown[]) => unknown) {
  const manager = { query: async (sql: string, params?: unknown[]) => handler(sql, params) } as unknown as EntityManager;
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(fn: (em: EntityManager) => Promise<T>) => fn(manager),
  } as unknown as DataSource;
}

describe('ManagerFinanceSecurityDeposits behavioral suite', () => {
  it('supports canonical 8 states, live PG enum allowlist, modes, and typed dotted error codes', () => {
    assert.equal(Object.keys(MANAGERFINANCESECURITYDEPOSITS_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_DEPOSIT_STATUSES], ['HELD', 'REFUNDED', 'FORFEITED']);
    assert.equal(normalizeDepositStatusFilter('held'), 'HELD');
    assert.equal(normalizeDepositStatusFilter('ALL'), undefined);
    assert.throws(() => normalizeDepositStatusFilter('PARTIAL_DEDUCTED'), ManagerFinanceSecurityDepositsValidationException);
    assert.equal(normalizeDepositRefundMode('BANK_TRANSFER'), 'BANK');
    assert.throws(() => normalizeDepositRefundMode('CHEQUE'), ManagerFinanceSecurityDepositsValidationException);
    assert.equal(sanitizeDepositsText('<b>Hi\u0000</b>', 20), 'Hi');
    assert.equal(escapeDepositsCsvCell('=CMD()'), `"'=CMD()"`);
    assert.equal(escapeDepositsCsvCell('  =CMD()'), `"'  =CMD()"`);
    assert.equal(escapeDepositsCsvCell('\uFEFF+1'), `"'\uFEFF+1"`);

    assert.equal(new ManagerFinanceSecurityDepositsValidationException().errorCode, 'MANAGER.DEPOSITS.VALIDATION_FAILED');
    assert.equal(new ManagerFinanceSecurityDepositsForbiddenException().getStatus(), 403);
    assert.equal(new ManagerFinanceSecurityDepositsConflictException().getStatus(), 409);
    assert.equal(new ManagerFinanceSecurityDepositsNotFoundException().getStatus(), 404);
    assert.equal(new ManagerFinanceSecurityDepositsDatabaseUnavailableException().getStatus(), 503);
    assert.equal(new ManagerFinanceSecurityDepositsTransactionFailedException().getStatus(), 500);
  });

  it('uses BigInt minor-unit math, rejects overflow, and strips PII in envelope RAG projection', () => {
    const domain = ManagerFinanceSecurityDepositsMapper.toDomain(sampleSqlRow());
    assert.equal(domain.refundableMinor, 80000);
    assert.throws(() => parseSafeDepositMinor('12.5', 'deposit'), ManagerFinanceSecurityDepositsValidationException);
    assert.throws(() => depositMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'deposit'), ManagerFinanceSecurityDepositsValidationException);

    const rag = mapManagerFinanceSecurityDepositsListToRag({
      success: true,
      data: [{ ...domain, email: 'a@b.com', phone: '9999999999', libraryId: LIB_ID, token: 'sec' }],
      meta: createManagerFinanceSecurityDepositsHarness().buildMeta(1, 1, 25),
    }) as { success: boolean; format: string; meta: { totalPages: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.success, true);
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 1);
    for (const key of ['email', 'phone', 'name', 'studentName', 'smartId', 'libraryId', 'token']) {
      assert.equal(key in rag.data[0].metadata, false);
    }
  });

  it('lists deposits with totalPages=0, tenant CSV date, formula escaping, and DB error propagation', async () => {
    const dsEmpty = makeDs((sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('COUNT(*)')) return [{ total: 0 }];
      return [];
    });
    const svcEmpty = new ManagerFinanceSecurityDepositsService(
      dsEmpty,
      new ManagerFinanceSecurityDepositsReadRepository(),
      new ManagerFinanceSecurityDepositsRepository(new ManagerFinanceSecurityDepositsReadRepository()),
    );
    const list = await svcEmpty.listDeposits(LIB_ID, { page: 1, limit: 25, branchId: BR_A }, { actorBranchId: BR_A });
    assert.equal(list.meta?.totalPages, 0);
    assert.deepEqual(list.data, []);
    await assert.rejects(
      () => svcEmpty.listDeposits(LIB_ID, { page: 1, limit: 25, branchId: BR_B }, { actorBranchId: BR_A }),
      ManagerFinanceSecurityDepositsForbiddenException,
    );

    const dsCsv = makeDs((sql) => {
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('COUNT(*)')) return [{ total: 1 }];
      return [sampleSqlRow({ studentName: '=SUM(1,1)' })];
    });
    const svcCsv = new ManagerFinanceSecurityDepositsService(
      dsCsv,
      new ManagerFinanceSecurityDepositsReadRepository(),
      new ManagerFinanceSecurityDepositsRepository(new ManagerFinanceSecurityDepositsReadRepository()),
    );
    const csv = await svcCsv.exportCsv(LIB_ID, {}, {});
    assert.equal(csv.data.filename, 'manager-security-deposits-2026-12-21.csv');
    assert.match(csv.data.csv, /"'=SUM\(1,1\)"/);
    assert.match(csv.data.csv, /Deposit,Deduction,Refundable,Currency/);
    assert.match(csv.data.csv, /,1000\.00,200\.00,800\.00,"INR"/);

    const svcNoDb = new ManagerFinanceSecurityDepositsService(
      undefined,
      new ManagerFinanceSecurityDepositsReadRepository(),
      new ManagerFinanceSecurityDepositsRepository(new ManagerFinanceSecurityDepositsReadRepository()),
    );
    await assert.rejects(() => svcNoDb.listDeposits(LIB_ID, {}, {}), ManagerFinanceSecurityDepositsDatabaseUnavailableException);

    const svcBoom = new ManagerFinanceSecurityDepositsService(
      makeDs(() => { throw new Error('pg down'); }),
      new ManagerFinanceSecurityDepositsReadRepository(),
      new ManagerFinanceSecurityDepositsRepository(new ManagerFinanceSecurityDepositsReadRepository()),
    );
    await assert.rejects(() => svcBoom.listDeposits(LIB_ID, {}, {}), ManagerFinanceSecurityDepositsTransactionFailedException);
  });

  it('executes deductDeposit with balanced ledger entries, active-refund 409, HELD/FORFEITED transitions, overflow 400, closed 409, cross-branch 403', async () => {
    const readRepo = new ManagerFinanceSecurityDepositsReadRepository();
    const repo = new ManagerFinanceSecurityDepositsRepository(readRepo);
    const queries: Array<{ sql: string; params?: unknown[] }> = [];

    const makeLocked = (status: string, deposit = '100000', deduct = '20000', branch = BR_A) => ({
      id: DEP_ID, branch_id: branch, member_id: MEM_ID,
      deposit_amount_minor_text: deposit, deduction_amount_minor_text: deduct, currency: 'INR', status,
    });

    const dsFull = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_staff')) return [{ displayName: 'Asha Manager' }];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('FOR UPDATE')) return [makeLocked('HELD')];
      if (sql.includes('LIMIT 1')) return [sampleSqlRow({ deductionAmountMinorText: '100000', status: 'FORFEITED' })];
      return [];
    });
    const out = await repo.deductDeposit(dsFull.manager, LIB_ID, DEP_ID, { deductionAmountMinor: 80000, reason: 'Damage', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' });
    assert.equal(out.status, 'FORFEITED');
    assert.ok(queries.some((q) => q.sql.includes('revision = revision + 1') && q.params?.[4] === 'FORFEITED'));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.ledger_entries') && q.sql.includes('SECURITY_DEPOSIT_LIABILITY') && q.sql.includes('DEPOSIT_FORFEIT_INCOME') && q.params?.[6] === '80000'));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')));
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events') && q.params?.[2] === MANAGER_SECURITY_DEPOSITS_EVENTS.DEPOSIT_SETTLED));

    const dsPartial = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_staff')) return [{ displayName: 'Asha Manager' }];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('FOR UPDATE')) return [makeLocked('HELD')];
      return [sampleSqlRow({ deductionAmountMinorText: '30000', status: 'HELD' })];
    });
    queries.length = 0;
    const partial = await repo.deductDeposit(dsPartial.manager, LIB_ID, DEP_ID, { deductionAmountMinor: 10000, reason: 'Key lost', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    assert.equal(partial.status, 'HELD');
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.ledger_entries') && q.params?.[6] === '10000'));
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.outbox_events')), false);

    const dsActiveRefund = makeDs((sql) => {
      if (sql.includes('FROM public.admin_refunds')) return [{ id: 'ref-1', status: 'PENDING' }];
      return [makeLocked('HELD')];
    });
    await assert.rejects(
      () => repo.deductDeposit(dsActiveRefund.manager, LIB_ID, DEP_ID, { deductionAmountMinor: 100, reason: 'Locked', businessDate: '2026-12-21' }, { actorBranchId: BR_A }),
      ManagerFinanceSecurityDepositsConflictException,
    );
    await assert.rejects(
      () => repo.deductDeposit(makeDs((sql) => (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements') ? [] : [makeLocked('HELD')])).manager, LIB_ID, DEP_ID, { deductionAmountMinor: 90000, reason: 'Too much', businessDate: '2026-12-21' }, { actorBranchId: BR_A }),
      ManagerFinanceSecurityDepositsValidationException,
    );
    await assert.rejects(
      () => repo.deductDeposit(makeDs(() => [makeLocked('REFUNDED')]).manager, LIB_ID, DEP_ID, { deductionAmountMinor: 100, reason: 'Closed', businessDate: '2026-12-21' }, { actorBranchId: BR_A }),
      ManagerFinanceSecurityDepositsConflictException,
    );
    await assert.rejects(
      () => repo.deductDeposit(makeDs(() => [makeLocked('HELD', '100000', '0', BR_B)]).manager, LIB_ID, DEP_ID, { deductionAmountMinor: 100, reason: 'Wrong', businessDate: '2026-12-21' }, { actorBranchId: BR_A }),
      ManagerFinanceSecurityDepositsForbiddenException,
    );
  });

  it('executes atomic refundDeposit with double-refund 409, inline deduction, transaction_utr, balanced ledger, and zero-refundable skip', async () => {
    const readRepo = new ManagerFinanceSecurityDepositsReadRepository();
    const repo = new ManagerFinanceSecurityDepositsRepository(readRepo);
    const queries: Array<{ sql: string; params?: unknown[] }> = [];

    const dsConflict = makeDs((sql) => {
      if (sql.includes('FROM public.admin_refunds')) return [{ id: 'ref-open', status: 'PENDING' }];
      return [{ id: DEP_ID, branch_id: BR_A, member_id: MEM_ID, deposit_amount_minor_text: '100000', deduction_amount_minor_text: '0', currency: 'INR', status: 'HELD' }];
    });
    await assert.rejects(
      () => repo.refundDeposit(dsConflict.manager, LIB_ID, DEP_ID, { mode: 'UPI', reason: 'Exit', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A }),
      ManagerFinanceSecurityDepositsConflictException,
    );

    const dsRefund = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_staff')) return [{ displayName: 'Asha Manager' }];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('FOR UPDATE')) {
        return [{ id: DEP_ID, branch_id: BR_A, member_id: MEM_ID, deposit_amount_minor_text: '100000', deduction_amount_minor_text: '25000', currency: 'INR', status: 'HELD' }];
      }
      return [sampleSqlRow({ deductionAmountMinorText: '40000', status: 'REFUNDED', refundedDate: '2026-12-21' })];
    });
    const refunded = await repo.refundDeposit(
      dsRefund.manager,
      LIB_ID,
      DEP_ID,
      { mode: 'BANK', reason: 'Exit', referenceId: 'UTR-2026-991', deductionAmountMinor: 15000, deductionReason: 'Desk scratch', businessDate: '2026-12-21' },
      { actorId: ACTOR_ID, actorBranchId: BR_A, actorRole: 'MANAGER' },
    );
    assert.equal(refunded.status, 'REFUNDED');
    const refundInsert = queries.find((q) => q.sql.includes('INSERT INTO public.admin_refunds'));
    assert.ok(refundInsert);
    assert.equal(refundInsert.params?.[6], '40000');
    assert.equal(refundInsert.params?.[7], '60000');
    assert.equal(refundInsert.params?.[9], 'BANK');
    assert.equal(refundInsert.params?.[10], 'UTR-2026-991');
    assert.equal(refundInsert.params?.[12], 'Exit');
    assert.equal(refundInsert.params?.[13], 'Asha Manager');
    const eventTypes = queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events')).map((q) => q.params?.[2]);
    assert.deepEqual(eventTypes, [MANAGER_SECURITY_DEPOSITS_EVENTS.DEPOSIT_SETTLED, MANAGER_SECURITY_DEPOSITS_EVENTS.REFUND_CREATED]);
    const refundLedger = queries.filter((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(refundLedger.length, 2);
    assert.ok(refundLedger.some((e) => e.sql.includes('DEPOSIT_FORFEIT_INCOME') && e.params?.[6] === '15000'));
    assert.ok(refundLedger.some((e) => e.params?.[9] === 'BANK_SETTLEMENT' && e.params?.[6] === '60000'));

    queries.length = 0;
    const dsZero = makeDs((sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.admin_staff')) return [{ displayName: 'Asha Manager' }];
      if (sql.includes('FROM public.admin_refunds') || sql.includes('FROM public.admin_daily_settlements')) return [];
      if (sql.includes('FOR UPDATE')) {
        return [{ id: DEP_ID, branch_id: BR_A, member_id: MEM_ID, deposit_amount_minor_text: '50000', deduction_amount_minor_text: '50000', currency: 'INR', status: 'HELD' }];
      }
      return [sampleSqlRow({ depositAmountMinorText: '50000', deductionAmountMinorText: '50000', status: 'FORFEITED', refundedDate: '2026-12-21' })];
    });
    await repo.refundDeposit(dsZero.manager, LIB_ID, DEP_ID, { mode: 'CASH', reason: 'Zero', businessDate: '2026-12-21' }, { actorId: ACTOR_ID, actorBranchId: BR_A });
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.admin_refunds')), false);
    assert.equal(queries.filter((q) => q.sql.includes('INSERT INTO public.outbox_events')).length, 1);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.ledger_entries')), false);

    // runDepositsOp maps PG 23505 -> 409 Conflict and 22P02 -> 400 Validation
    await assert.rejects(
      () => runDepositsOp(async () => { throw Object.assign(new Error('dup'), { code: '23505' }); }),
      ManagerFinanceSecurityDepositsConflictException,
    );
    await assert.rejects(
      () => runDepositsOp(async () => { throw Object.assign(new Error('bad uuid'), { driverError: { code: '22P02' } }); }),
      ManagerFinanceSecurityDepositsValidationException,
    );
  });
});
