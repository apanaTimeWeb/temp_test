// RESPONSIBILITY: Unit specification covering 8 states, actor enforcement, qualified SQL, row locking, ledger splits, audit, outbox, and RAG redaction.
// FLOW: node --test -> admin-finance-security-deposits.spec.ts -> service/repo/mapper assertions

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ADMINFINANCESECURITYDEPOSITS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-tests/fixtures/admin-finance-security-deposits-8states.fixture.js';
import { createAdminFinanceSecurityDepositsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-tests/harness/admin-finance-security-deposits.harness.js';
import {
  AdminFinanceSecurityDepositCreateDto,
  AdminFinanceSecurityDepositSettleDto,
  AdminFinanceSecurityDepositsListQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-dto/admin-finance-security-deposits.dto.js';
import { mapAdminFinanceSecurityDepositsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits-rag.mapper.js';
import {
  escapeDepositLikePattern,
  formatDepositDateOnly,
  isValidDepositCalendarDate,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';
import { AdminFinanceSecurityDepositsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits.repository.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';
import {
  AdminFinanceDepositsConflictException,
  AdminFinanceDepositsNotFoundException,
  AdminFinanceDepositsTransactionFailedException,
  AdminFinanceDepositsUnauthorizedException,
  AdminFinanceDepositsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-exceptions/admin-finance-security-deposits.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const DEPOSIT_ID = '33333333-3333-4333-8333-333333333333';
const MEMBER_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';

function sampleRow(overrides: Record<string, unknown> = {}) {
  return {
    id: DEPOSIT_ID,
    library_id: LIB_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Central Library',
    member_id: MEMBER_ID,
    student_name: 'Neha Gupta',
    smart_id: 'SL-202',
    student_phone: '9876543210',
    deposit_amount_minor: '200000',
    deduction_amount_minor: '0',
    currency: 'INR',
    deduction_reason: null,
    collected_by: ACTOR_ID,
    collected_date: '2026-04-01',
    refunded_date: null,
    seat_code: 'B-09',
    status: 'HELD',
    created_at: new Date('2026-04-01T10:00:00Z'),
    ...overrides,
  };
}

function makeDs(queryFn: (sql: string, params?: unknown[]) => Promise<unknown>): DataSource {
  const manager = { query: queryFn } as unknown as EntityManager;
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminFinanceSecurityDeposits unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINFINANCESECURITYDEPOSITS_8_STATES).length, 8);
    assert.equal(ADMINFINANCESECURITYDEPOSITS_8_STATES.empty.total, 0);
    const meta = createAdminFinanceSecurityDepositsHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('formats Date-only values with UTC getters and validates calendar dates & LIKE escaping', () => {
    assert.equal(formatDepositDateOnly(new Date(Date.UTC(2026, 11, 16, 0, 0, 0))), '2026-12-16');
    assert.equal(formatDepositDateOnly('2026-04-12'), '2026-04-12');
    assert.equal(formatDepositDateOnly(null), null);
    assert.equal(isValidDepositCalendarDate('2026-02-28'), true);
    assert.equal(isValidDepositCalendarDate('2026-02-29'), false);
    assert.equal(escapeDepositLikePattern('A-10%_\\'), 'A-10\\%\\_\\\\');
  });

  it('strips PII keys including studentName, studentPhone, smartId, collectedBy, transactionRef, and beneficiaryAccount in RAG output', () => {
    const rag = mapAdminFinanceSecurityDepositsListToRag([
      {
        id: DEPOSIT_ID,
        studentName: 'Neha Gupta',
        smartId: 'SL-202',
        studentPhone: '999',
        collectedBy: ACTOR_ID,
        email: 'a@b.c',
        transactionRef: 'UTR-123',
        transaction_ref: 'UTR-456',
        beneficiaryAccount: 'neha@upi',
        beneficiary_account: '1234567890',
      },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-finance-security-deposits');
    assert.equal(rag[0].title, 'admin-finance-security-deposits-0');
    for (const k of ['email', 'studentName', 'studentPhone', 'smartId', 'collectedBy', 'transactionRef', 'transaction_ref', 'beneficiaryAccount', 'beneficiary_account']) {
      assert.equal(k in rag[0].metadata, false);
    }
  });

  it('validates libraryId, calendar dates, and date range order; lists with ESCAPE and id tiebreaker', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return [{ total: '1' }];
      return [sampleRow()];
    });
    const service = new AdminFinanceSecurityDepositsService(ds, new AdminFinanceSecurityDepositsRepository());

    await assert.rejects(() => service.listDeposits(undefined), AdminFinanceDepositsValidationException);
    await assert.rejects(() => service.listDeposits(LIB_ID, undefined, undefined, 1, 10, undefined, '2026-02-30'), AdminFinanceDepositsValidationException);
    await assert.rejects(() => service.listDeposits(LIB_ID, undefined, undefined, 1, 10, undefined, '2026-05-01', '2026-04-01'), AdminFinanceDepositsValidationException);

    const res = await service.listDeposits(LIB_ID, BRANCH_ID, 'HELD', 2, 10, '50%_seat', '2026-04-01', '2026-04-30');
    assert.equal(res.meta?.total, 1);
    assert.equal(calls.some((c) => c.sql.includes("ESCAPE '\\'") && c.sql.includes('ORDER BY sd.created_at DESC, sd.id DESC')), true);
    assert.equal(calls.some((c) => c.params.includes('%50\\%\\_seat%')), true);
  });

  it('enforces 401 actor auth, ignores spoofed collectedBy, uses qualified RETURNING, and writes ledger/audit/outbox', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('INSERT INTO public.admin_security_deposits')) return [[sampleRow()], 1];
      if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
      if (sql.includes('FROM public.admin_members m')) return [{ id: MEMBER_ID }];
      return [];
    });
    const service = new AdminFinanceSecurityDepositsService(ds, new AdminFinanceSecurityDepositsRepository());

    await assert.rejects(
      () => service.createDeposit(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, depositAmountMinor: 200000, collectedDate: '2026-04-01' }),
      AdminFinanceDepositsUnauthorizedException,
    );

    const created = await service.createDeposit(
      LIB_ID,
      { branchId: BRANCH_ID, memberId: MEMBER_ID, depositAmountMinor: 200000, collectedBy: 'spoofed', collectedDate: '2026-04-01' },
      { actorId: ACTOR_ID, actorRole: 'ADMIN' },
    );
    assert.equal(created.statusCode, 201);
    const insertCall = calls.find((c) => c.sql.includes('INSERT INTO public.admin_security_deposits'));
    assert.equal(insertCall?.params[6], 'Priya Admin');
    assert.equal(insertCall?.params[9], 'CASH');
    assert.equal(insertCall?.sql.includes('public.admin_security_deposits.library_id'), true);
    const createLedgerCall = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(createLedgerCall?.sql.includes("'SECURITY_DEPOSIT'"), true);
    assert.equal(createLedgerCall?.sql.includes('source_type'), true);
    assert.equal(createLedgerCall?.sql.includes('branch_id'), true);
    assert.equal(createLedgerCall?.params[6], BRANCH_ID);
    assert.equal(createLedgerCall?.params[7], DEPOSIT_ID);
    assert.equal(createLedgerCall?.params[8], '2026-04-01');
    assert.equal(createLedgerCall?.params[9], 'CASH_RECEIPTS');
    assert.equal(calls.some((c) => c.sql.includes('SECURITY_DEPOSIT_LIABILITY')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('FINANCE.SECURITY_DEPOSIT.CREATED') && c.params[5] === 1), true);

    // MGR-27.1: Verify non-cash modes persist normalized mode and canonical clearing accounts
    for (const [inputMode, expectedMode, expectedAcct] of [
      ['UPI', 'UPI', 'UPI_CLEARING'],
      ['CARD', 'CARD', 'CARD_SETTLEMENT'],
      ['BANK_TRANSFER', 'BANK', 'BANK_SETTLEMENT'],
    ] as const) {
      calls.length = 0;
      await service.createDeposit(
        LIB_ID,
        { branchId: BRANCH_ID, memberId: MEMBER_ID, depositAmountMinor: 100000, mode: inputMode, collectedDate: '2026-04-02' },
        { actorId: ACTOR_ID, actorRole: 'ADMIN' },
      );
      const ins = calls.find((c) => c.sql.includes('INSERT INTO public.admin_security_deposits'));
      const ldg = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
      assert.equal(ins?.params[9], expectedMode);
      assert.equal(ldg?.params[9], expectedAcct);
    }
  });

  it('rejects duplicate active HELD deposit with 409 unless overrideReason is provided', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FROM public.admin_members m')) return [{ id: MEMBER_ID }];
      if (sql.includes('FROM public.admin_security_deposits') && sql.includes("status = 'HELD'")) return [{ id: DEPOSIT_ID }];
      if (sql.includes('FROM public.users')) return [{ display_name: 'Priya Admin' }];
      if (sql.includes('INSERT INTO public.admin_security_deposits')) return [[sampleRow()], 1];
      return [];
    });
    const service = new AdminFinanceSecurityDepositsService(ds, new AdminFinanceSecurityDepositsRepository());
    const basePayload = { branchId: BRANCH_ID, memberId: MEMBER_ID, depositAmountMinor: 200000, collectedDate: '2026-04-01' };

    await assert.rejects(() => service.createDeposit(LIB_ID, basePayload, { actorId: ACTOR_ID, actorRole: 'ADMIN' }), AdminFinanceDepositsConflictException);
    const overridden = await service.createDeposit(LIB_ID, { ...basePayload, overrideReason: 'Additional locker key deposit' }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(overridden.statusCode, 201);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && String(c.params[8]).includes('Additional locker key deposit')), true);
  });

  it('distinguishes 404/409/400 under FOR UPDATE and splits REFUNDED ledger entries cleanly', async () => {
    let scenario: 'missing' | 'settled' | 'held' = 'missing';
    let postedForfeit = '0';
    let postedLiability = '0';
    const ledger: Array<{ sql: string; params: unknown[] }> = [];
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FOR UPDATE OF sd')) {
        if (scenario === 'missing') return [];
        if (scenario === 'settled') return [sampleRow({ status: 'REFUNDED' })];
        return [sampleRow({ status: 'HELD' })];
      }
      if (sql.includes('FROM public.admin_security_deposits') && sql.includes('FOR UPDATE')) {
        return scenario === 'held' ? [sampleRow({ status: 'HELD', deduction_amount_minor: postedForfeit })] : [];
      }
      if (sql.includes('posted_forfeit_minor')) {
        return [{ posted_forfeit_minor: postedForfeit, posted_liability_debit_minor: postedLiability, tenant_today: '2026-04-12' }];
      }
      if (sql.includes('UPDATE public.admin_security_deposits')) {
        return [[sampleRow({ status: String(params[2]), deduction_amount_minor: String(params[3]), refunded_date: params[2] === 'HELD' ? null : '2026-04-12' })], 1];
      }
      if (sql.includes('INSERT INTO public.ledger_entries')) {
        ledger.push({ sql, params });
        if (sql.includes('DEPOSIT_FORFEIT_INCOME')) postedForfeit = '50000';
        if (sql.includes('SECURITY_DEPOSIT_LIABILITY')) postedLiability = String(params[3]);
        return [];
      }
      return [];
    });
    const service = new AdminFinanceSecurityDepositsService(ds, new AdminFinanceSecurityDepositsRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    await assert.rejects(() => service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'REFUNDED' }, BRANCH_ID, undefined), AdminFinanceDepositsUnauthorizedException);
    await assert.rejects(() => service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'REFUNDED' }, BRANCH_ID, actor), AdminFinanceDepositsNotFoundException);
    scenario = 'settled';
    await assert.rejects(() => service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'FORFEITED' }, BRANCH_ID, actor), AdminFinanceDepositsConflictException);
    scenario = 'held';
    await assert.rejects(() => service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'REFUNDED', deductionAmountMinor: 250000 }, BRANCH_ID, actor), AdminFinanceDepositsValidationException);

    const partial = await service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'HELD', deductionAmountMinor: 50000 }, BRANCH_ID, actor);
    assert.equal(partial.data.status, 'HELD');
    // Partial deduction posts incremental DR liability / CR forfeit income immediately (prevents missed P&L income on HELD rows).
    assert.equal(ledger.length, 1);
    assert.equal(ledger[0].params[3], '50000');
    ledger.length = 0;

    const refunded = await service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'REFUNDED', deductionAmountMinor: 50000, refundedDate: '2026-04-12', refundMode: 'UPI', transactionRef: 'UPI-999' }, BRANCH_ID, actor);
    assert.equal(refunded.data.status, 'REFUNDED');
    // Only remaining liability (150000) and net refund credit (150000) are posted — zero double-debit or double-forfeit!
    assert.equal(ledger.length, 2);
    assert.equal(ledger[0].params[3], '150000');
    assert.equal(ledger[0].params[5], BRANCH_ID);
    assert.equal(ledger[0].params[6], DEPOSIT_ID);
    assert.equal(ledger[0].params[7], '2026-04-12');
    assert.equal(ledger[1].params[3], 'UPI_CLEARING');
    assert.equal(ledger[1].params[4], '150000');
    assert.equal(ledger.every((l) => l.sql.includes("'SECURITY_DEPOSIT'")), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('FINANCE.SECURITY_DEPOSIT.SETTLED') && String(c.params[4]).includes('UPI-999')), true);
  });

  it('maps PostgreSQL error codes 23505 -> 409, 22P02 -> 400, and logs PII-free SECURITY_DEPOSITS_DB_ERROR on unknown -> 500', async () => {
    const repo = new AdminFinanceSecurityDepositsRepository();
    await assert.rejects(() => new AdminFinanceSecurityDepositsService(makeDs(async () => { throw { code: '23505' }; }), repo).listDeposits(LIB_ID), AdminFinanceDepositsConflictException);
    await assert.rejects(() => new AdminFinanceSecurityDepositsService(makeDs(async () => { throw { code: '22P02' }; }), repo).listDeposits(LIB_ID), AdminFinanceDepositsValidationException);
    const otherService = new AdminFinanceSecurityDepositsService(makeDs(async () => { throw new Error('boom-secret-detail'); }), repo);
    const logged: string[] = [];
    const logger = (otherService as unknown as { logger: { error: (msg: string) => void } }).logger;
    const origError = logger.error;
    logger.error = (msg: string) => { logged.push(msg); };
    try {
      await assert.rejects(() => otherService.listDeposits(LIB_ID), AdminFinanceDepositsTransactionFailedException);
    } finally {
      logger.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0], /SECURITY_DEPOSITS_DB_ERROR name=Error pgCode=none/);
    assert.equal(logged[0].includes('boom-secret-detail'), false);
  });

  it('validates strict ISO-4217 uppercase currency and real YYYY-MM-DD calendar dates in DTOs', () => {
    const valid = plainToInstance(AdminFinanceSecurityDepositCreateDto, {
      branchId: BRANCH_ID, memberId: MEMBER_ID, depositAmountMinor: 150000, currency: ' INR ', collectedDate: ' 2026-02-28 ',
    });
    assert.equal(validateSync(valid).length, 0);
    assert.equal(valid.currency, 'INR');
    assert.equal(valid.collectedDate, '2026-02-28');

    for (const currency of ['inr', 'ZZZ', 'IN', 'INRR', 123]) {
      const bad = plainToInstance(AdminFinanceSecurityDepositCreateDto, {
        branchId: BRANCH_ID, memberId: MEMBER_ID, depositAmountMinor: 150000, currency, collectedDate: '2026-02-28',
      });
      assert.ok(validateSync(bad).some((e) => e.property === 'currency'), `Expected currency rejection for ${String(currency)}`);
    }

    const badCreateDate = plainToInstance(AdminFinanceSecurityDepositCreateDto, {
      branchId: BRANCH_ID, memberId: MEMBER_ID, depositAmountMinor: 150000, currency: 'USD', collectedDate: '2026-02-29',
    });
    assert.ok(validateSync(badCreateDate).some((e) => e.property === 'collectedDate'));

    const badSettleDate = plainToInstance(AdminFinanceSecurityDepositSettleDto, { refundedDate: '2026-13-01' });
    assert.ok(validateSync(badSettleDate).some((e) => e.property === 'refundedDate'));

    const badListDates = plainToInstance(AdminFinanceSecurityDepositsListQueryDto, { dateFrom: '2026-04-31', dateTo: '2026-00-10' });
    const listProps = validateSync(badListDates).map((e) => e.property);
    assert.ok(listProps.includes('dateFrom') && listProps.includes('dateTo'));

    const goodDelta = plainToInstance(AdminFinanceSecurityDepositSettleDto, { status: 'HELD', deductionDeltaMinor: 15000 });
    assert.equal(validateSync(goodDelta).length, 0);
    const badDelta = plainToInstance(AdminFinanceSecurityDepositSettleDto, { status: 'HELD', deductionDeltaMinor: 0 });
    assert.ok(validateSync(badDelta).some((e) => e.property === 'deductionDeltaMinor'));
  });

  it('supports atomic deductionDeltaMinor, reason appending, lost_key_fee_minor lookup, and member options endpoint', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return [{ total: '1' }];
      if (sql.includes('FROM public.admin_security_deposits sd') && !sql.includes('FOR UPDATE OF sd')) {
        return [sampleRow({ lost_key_fee_minor: '25000' })];
      }
      if (sql.includes('FOR UPDATE OF sd')) {
        return [sampleRow({ status: 'HELD', deposit_amount_minor: '200000', deduction_amount_minor: '50000', deduction_reason: 'Locker Key Lost' })];
      }
      if (sql.includes('FROM public.admin_security_deposits') && sql.includes('FOR UPDATE')) {
        return [sampleRow({ status: 'HELD', deposit_amount_minor: '200000', deduction_amount_minor: '50000' })];
      }
      if (sql.includes('posted_forfeit_minor')) {
        return [{ posted_forfeit_minor: '50000', posted_liability_debit_minor: '50000', tenant_today: '2026-04-12' }];
      }
      if (sql.includes('UPDATE public.admin_security_deposits')) {
        return [[sampleRow({ status: String(params[2]), deduction_amount_minor: String(params[3]), deduction_reason: 'Locker Key Lost; Desk Damage' })], 1];
      }
      if (sql.includes('FROM public.admin_members m')) {
        return [{ id: MEMBER_ID, branch_id: BRANCH_ID, name: 'Neha Gupta', member_code: 'SL-202', status: 'ACTIVE' }];
      }
      return [];
    });
    const service = new AdminFinanceSecurityDepositsService(ds, new AdminFinanceSecurityDepositsRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    const listed = await service.listDeposits(LIB_ID, BRANCH_ID);
    assert.equal(listed.data[0].lostKeyFeeMinor, '25000');
    assert.ok(calls.some((c) => c.sql.includes('FROM public.admin_locker_policies lp')));

    await assert.rejects(
      () => service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'HELD', deductionDeltaMinor: 1000, deductionAmountMinor: 1000 }, BRANCH_ID, actor),
      AdminFinanceDepositsValidationException,
    );
    await assert.rejects(
      () => service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'HELD', deductionDeltaMinor: 160000 }, BRANCH_ID, actor),
      AdminFinanceDepositsValidationException,
    );

    const deltaRes = await service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'HELD', deductionDeltaMinor: 50000, deductionReason: 'Desk Damage' }, BRANCH_ID, actor);
    assert.equal(deltaRes.data.deductionAmountMinor, '100000');
    const upd = calls.find((c) => c.sql.includes('UPDATE public.admin_security_deposits'));
    assert.equal(upd?.params[7], '50000');
    assert.equal(upd?.params[8], true);

    const forfeitRes = await service.settleDeposit(LIB_ID, DEPOSIT_ID, { status: 'HELD', deductionDeltaMinor: 150000, deductionReason: 'Full forfeit' }, BRANCH_ID, actor);
    assert.equal(forfeitRes.data.status, 'FORFEITED');

    const members = await service.listMemberOptions(LIB_ID, BRANCH_ID, '50%_neha', 10);
    assert.equal(members.data.length, 1);
    assert.equal(members.data[0].memberCode, 'SL-202');
    assert.ok(calls.some((c) => c.sql.includes("ESCAPE '\\'") && c.params.includes('%50\\%\\_neha%')));
  });
});
