// RESPONSIBILITY: Behavioral unit tests covering validation, tenant/branch scoping, actor spoofing guard, BigInt math, PG enum mapping, APPROVED conflict, audit/outbox, CSV safety, and RAG projection (Rules 11, 101).

import 'reflect-metadata';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_DAILY_SETTLEMENT_EVENTS } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import { ManagerAccountingDailySettlementCommandController } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-controllers/manager-accounting-daily-settlement-command.controller.js';
import {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';
import {
  ManagerAccountingDailySettlementConflictException,
  ManagerAccountingDailySettlementDatabaseUnavailableException,
  ManagerAccountingDailySettlementForbiddenException,
  ManagerAccountingDailySettlementNotFoundException,
  ManagerAccountingDailySettlementTransactionFailedException,
  ManagerAccountingDailySettlementValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';
import {
  escapeCsvCell,
  parseSafeMinorInt,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement.mapper.js';
import { mapManagerAccountingDailySettlementListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement-rag.mapper.js';
import { ManagerAccountingDailySettlementRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement.repository.js';
import { ManagerAccountingDailySettlementService } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-services/manager-accounting-daily-settlement.service.js';
import { MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/fixtures/manager-accounting-daily-settlement-8states.fixture.js';
import { createManagerAccountingDailySettlementHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/harness/manager-accounting-daily-settlement.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const SPOOF_ACTOR_ID = '55555555-5555-4555-8555-555555555555';
const SETTLEMENT_ID = '66666666-6666-4666-8666-666666666666';

function mockSettlementRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SETTLEMENT_ID,
    branchId: BRANCH_ID,
    settlementDate: '2026-12-21',
    shiftName: 'Morning',
    managerId: ACTOR_ID,
    managerName: 'Ravi Kumar',
    openingCashMinor: '100000',
    cashCollectedMinor: '500000',
    upiCollectedMinor: '200000',
    expensesPaidMinor: '50000',
    expectedClosingCashMinor: '550000',
    actualHandoverCashMinor: '550000',
    differenceMinor: '0',
    currency: 'INR',
    bankDepositSlipUrl: null,
    bankReferenceNumber: null,
    managerNotes: null,
    status: 'PENDING_APPROVAL',
    ...overrides,
  };
}

describe('ManagerAccountingDailySettlement behavioral unit suite', () => {
  it('provides 8 canonical states, safe harness pagination, and PII-stripped RAG projection', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGDAILYSETTLEMENT_8_STATES).length, 8);
    const harness = createManagerAccountingDailySettlementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);

    const rag = mapManagerAccountingDailySettlementListToRag([
      { id: SETTLEMENT_ID, shiftName: 'Morning', email: 'a@b.com', libraryId: LIB_ID, managerId: ACTOR_ID },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-accounting-daily-settlement');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
    assert.equal('managerId' in rag[0].metadata, false);
  });

  it('sanitizes CSV formula injection and detects BigInt minor-unit overflow', () => {
    assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
    assert.equal(escapeCsvCell('+1+1'), `"'+1+1"`);
    assert.equal(escapeCsvCell('Morning "A"'), `"Morning ""A"""`);
    assert.equal(parseSafeMinorInt('3000000000', 'cashCollectedMinor'), 3000000000);
    assert.throws(
      () => parseSafeMinorInt('9999999999999999999', 'cashCollectedMinor'),
      ManagerAccountingDailySettlementValidationException,
    );
  });

  it('validates DTOs with class-validator including XSS URL rejection and legacy status aliases', async () => {
    const badSlip = plainToInstance(SettleManagerShiftDto, {
      actualHandoverCashMinor: 1000,
      bankDepositSlipUrl: 'javascript:alert(1)',
    });
    const badErrors = await validate(badSlip);
    assert.equal(badErrors.some((e) => e.property === 'bankDepositSlipUrl'), true);

    const okQuery = plainToInstance(ManagerDailySettlementQueryDto, { status: 'variance', date: '2026-12-21' });
    assert.equal((await validate(okQuery)).length, 0);
    assert.equal(okQuery.status, 'VARIANCE');

    const canonicalQuery = plainToInstance(ManagerDailySettlementQueryDto, { status: 'DISCREPANCY_FLAGGED' });
    assert.equal((await validate(canonicalQuery)).length, 0);
  });

  it('maps legacy status alias VARIANCE -> DISCREPANCY_FLAGGED and returns totalPages=0 for empty results', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerAccountingDailySettlementService(ds, new ManagerAccountingDailySettlementRepository());

    const res = await service.listSettlements(LIB_ID, { status: 'VARIANCE', page: 1, limit: 10 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(res.meta?.totalPages, 0);
    assert.equal(res.meta?.hasNextPage, false);
    const countCall = calls.find((c) => c.sql.includes('COUNT(*)'));
    assert.ok(countCall);
    assert.deepEqual(countCall.params[2], ['DISCREPANCY_FLAGGED']);
    assert.match(calls[1].sql, /ORDER BY settlement_date DESC, created_at DESC, id DESC/);
  });

  it('forbids branch spoofing and fails closed when DB throws or is unavailable', async () => {
    const dsOff = { isInitialized: false } as unknown as DataSource;
    const svcOff = new ManagerAccountingDailySettlementService(dsOff, new ManagerAccountingDailySettlementRepository());
    await assert.rejects(
      () => svcOff.listSettlements(LIB_ID, {}, { actorId: ACTOR_ID }),
      ManagerAccountingDailySettlementDatabaseUnavailableException,
    );

    const emErr = { query: async () => { throw new Error('pg boom'); } } as unknown as EntityManager;
    const dsErr = { isInitialized: true, manager: emErr } as unknown as DataSource;
    const svcErr = new ManagerAccountingDailySettlementService(dsErr, new ManagerAccountingDailySettlementRepository());
    await assert.rejects(
      () => svcErr.listSettlements(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingDailySettlementForbiddenException,
    );
    await assert.rejects(
      () => svcErr.getKpis(LIB_ID, { date: '2026-12-21' }, { actorId: ACTOR_ID }),
      ManagerAccountingDailySettlementTransactionFailedException,
    );
    await assert.rejects(
      () => svcErr.getKpis(LIB_ID, { branchId: 'not-a-uuid' }, { actorId: ACTOR_ID }),
      ManagerAccountingDailySettlementValidationException,
    );
  });

  it('rejects invalid calendar dates and non-existent target branches', async () => {
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [];
        return [];
      },
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      manager: em,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
    } as unknown as DataSource;
    const service = new ManagerAccountingDailySettlementService(ds, new ManagerAccountingDailySettlementRepository());

    await assert.rejects(
      () => service.listSettlements(LIB_ID, { date: '2026-02-31' }, { actorId: ACTOR_ID }),
      ManagerAccountingDailySettlementValidationException,
    );
    await assert.rejects(
      () => service.settleShift(LIB_ID, 'Morning', { actualHandoverCashMinor: 1000, branchId: BRANCH_ID }, { actorId: ACTOR_ID }),
      ManagerAccountingDailySettlementNotFoundException,
    );
  });

  it('blocks overwriting an APPROVED settlement with 409 CONFLICT', async () => {
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('admin_payments')) return [{ totalCashCollectedMinor: '500000', totalUpiCollectedMinor: '100000', totalExpensesMinor: '50000', pendingCount: 0, settledCount: 1 }];
        if (sql.includes('FOR UPDATE')) return [{ id: SETTLEMENT_ID, status: 'APPROVED' }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      manager: em,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
    } as unknown as DataSource;
    const service = new ManagerAccountingDailySettlementService(ds, new ManagerAccountingDailySettlementRepository());

    await assert.rejects(
      () => service.settleShift(LIB_ID, 'Morning', { actualHandoverCashMinor: 550000, settlementDate: '2026-12-21' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) =>
        err instanceof ManagerAccountingDailySettlementConflictException &&
        err.getStatus() === HttpStatus.CONFLICT &&
        err.errorCode === 'ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED',
    );
  });

  it('uses verified JWT actorId (ignoring spoofed dto.managerId), writes audit_logs + outbox_events atomically', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('admin_payments')) return [{ totalCashCollectedMinor: '500000', totalUpiCollectedMinor: '200000', totalExpensesMinor: '50000', pendingCount: 0, settledCount: 0 }];
        if (sql.includes('FOR UPDATE')) return [];
        if (sql.includes('FROM public.admin_daily_settlements') && sql.includes('id = $2::uuid')) {
          return [mockSettlementRow({ status: 'DISCREPANCY_FLAGGED', actualHandoverCashMinor: '540000', differenceMinor: '-10000' })];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      manager: em,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
    } as unknown as DataSource;
    const service = new ManagerAccountingDailySettlementService(ds, new ManagerAccountingDailySettlementRepository());
    const controller = new ManagerAccountingDailySettlementCommandController(service);

    const res = await controller.settleShift(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      'Morning',
      {
        managerId: SPOOF_ACTOR_ID,
        openingCashMinor: 100000,
        actualHandoverCashMinor: 540000,
        settlementDate: '2026-12-21',
      },
    );

    assert.equal(res.success, true);
    assert.equal(res.data.status, 'DISCREPANCY_FLAGGED');
    const insertCall = calls.find((c) => c.sql.includes('INSERT INTO public.admin_daily_settlements'));
    assert.ok(insertCall);
    assert.equal(insertCall.params[5], ACTOR_ID);
    assert.equal(insertCall.params[13], '550000');
    assert.equal(insertCall.params[16], '-10000');
    assert.equal(insertCall.params[21], 'DISCREPANCY_FLAGGED');

    const auditCall = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs'));
    assert.ok(auditCall);
    assert.equal(auditCall.params[1], ACTOR_ID);

    const outboxCall = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outboxCall);
    assert.equal(outboxCall.params[2], MANAGER_DAILY_SETTLEMENT_EVENTS.DISCREPANCY_FLAGGED);
    const envelope = JSON.parse(String(outboxCall.params[4])) as Record<string, unknown>;
    assert.equal(envelope.eventName, MANAGER_DAILY_SETTLEMENT_EVENTS.DISCREPANCY_FLAGGED);
    assert.equal(envelope.eventVersion, 1);
    assert.deepEqual(envelope.tenantScope, { libraryId: LIB_ID, branchId: BRANCH_ID });
    assert.equal(envelope.aggregateId, SETTLEMENT_ID);
    assert.equal(envelope.settlementId, SETTLEMENT_ID);
    assert.equal(envelope.libraryId, LIB_ID);
    assert.equal(envelope.branchId, BRANCH_ID);
    assert.equal(envelope.actorId, ACTOR_ID);
    assert.equal(envelope.currency, 'INR');
    assert.equal(envelope.resolutionAction, null);
    assert.equal(typeof envelope.occurredAt, 'string');
    assert.equal(typeof envelope.correlationId, 'string');
  });

  it('uses real PG payment/settlement enums in KPI query and exports multi-page formula-safe CSV', async () => {
    const calls: Array<{ sql: string }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql });
        if (sql.includes('admin_payments')) {
          return [{ totalCashCollectedMinor: '250000', totalUpiCollectedMinor: '100000', totalExpensesMinor: '50000', pendingCount: 2, settledCount: 1 }];
        }
        if (sql.includes('COUNT(*)')) return [{ total: 101 }];
        const offset = Number(params[params.length - 1] ?? 0);
        if (offset === 0) {
          return Array.from({ length: 100 }, (_, i) => mockSettlementRow({ id: `row-${i}`, managerName: i === 0 ? '=CMD()' : `Mgr ${i}` }));
        }
        return [mockSettlementRow({ id: 'row-100', managerName: 'Last Mgr' })];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerAccountingDailySettlementService(ds, new ManagerAccountingDailySettlementRepository());

    const kpis = await service.getKpis(LIB_ID, { date: '2026-12-21' }, { actorId: ACTOR_ID });
    assert.equal(kpis.data.netExpectedCashMinor, 200000);
    assert.match(calls[0].sql, /'PAID', 'COMPLETED'/);
    assert.match(calls[0].sql, /'PENDING_APPROVAL', 'DISCREPANCY_FLAGGED'/);
    assert.match(calls[0].sql, /WITH currency_ref AS/);
    assert.match(calls[0].sql, /public\.admin_security_deposits/);
    assert.doesNotMatch(calls[0].sql, /status::text = 'HELD'/);
    assert.match(calls[0].sql, /UPPER\(COALESCE\(d\.mode, 'CASH'\)\) = 'CASH'/);
    assert.match(calls[0].sql, /UPPER\(COALESCE\(d\.mode, 'CASH'\)\) = 'UPI'/);
    assert.match(calls[0].sql, /UPPER\(COALESCE\(d\.mode, 'CASH'\)\) = 'CARD'/);
    assert.match(calls[0].sql, /UPPER\(COALESCE\(d\.mode, 'CASH'\)\) IN \('BANK', 'BANK_TRANSFER'\)/);
    assert.match(calls[0].sql, /pendingApprovalCount/);
    assert.match(calls[0].sql, /discrepancyCount/);
    assert.match(calls[0].sql, /UPPER\(COALESCE\(NULLIF\(TRIM\(payment_method\), ''\), 'CASH'\)\) = 'CASH'/);
    assert.match(calls[0].sql, /mode = 'CARD'/);
    assert.match(calls[0].sql, /UPPER\(mode::text\) IN \('BANK', 'BANK_TRANSFER'\)/);
    assert.match(calls[0].sql, /public\.admin_refunds/);
    assert.equal((calls[0].sql.match(/currency = currency_ref\.code/g) ?? []).length, 10);

    const csvRes = await service.exportCsv(LIB_ID, { date: '2026-12-21' }, { actorId: ACTOR_ID });
    assert.equal(csvRes.data.count, 101);
    assert.equal(csvRes.data.truncated, false);
    assert.equal(csvRes.data.csv.startsWith('\uFEFF'), true);
    assert.equal(csvRes.data.csv.includes('\r\n'), true);
    assert.equal(csvRes.data.csv.includes('Opening Cash'), true);
    assert.equal(csvRes.data.csv.includes('Cash Collected'), true);
    assert.equal(csvRes.data.csv.includes('Retained Float'), true);
    assert.equal(csvRes.data.csv.includes('Bank Reference'), true);
    assert.equal(csvRes.data.csv.includes('Manager Notes'), true);
    assert.equal(csvRes.data.csv.includes('"5000.00"'), true);
    assert.equal(csvRes.data.csv.includes('Difference'), true);
    assert.equal(csvRes.data.csv.includes(`"'=CMD()"`), true);
  });

  it('emits ACCOUNTING.DAILY_SETTLEMENT.CREATED on zero difference and maps PG 23505/22P02 cleanly', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('admin_payments')) return [{ totalCashCollectedMinor: '500000', totalUpiCollectedMinor: '0', totalExpensesMinor: '50000', pendingCount: 0, settledCount: 0 }];
        if (sql.includes('FOR UPDATE')) return [];
        if (sql.includes('FROM public.admin_daily_settlements') && sql.includes('id = $2::uuid')) return [mockSettlementRow()];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerAccountingDailySettlementService(ds, new ManagerAccountingDailySettlementRepository());

    const ok = await service.settleShift(LIB_ID, 'Morning', { openingCashMinor: 100000, actualHandoverCashMinor: 550000, settlementDate: '2026-12-21' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(ok.data.status, 'PENDING_APPROVAL');
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params[2], MANAGER_DAILY_SETTLEMENT_EVENTS.CREATED);

    const dsDup = { isInitialized: true, manager: { query: async () => { throw { code: '23505' }; } } } as unknown as DataSource;
    const svcDup = new ManagerAccountingDailySettlementService(dsDup, new ManagerAccountingDailySettlementRepository());
    await assert.rejects(() => svcDup.listSettlements(LIB_ID, {}, { actorId: ACTOR_ID }), ManagerAccountingDailySettlementConflictException);

    const dsBad = { isInitialized: true, manager: { query: async () => { throw { driverError: { code: '22P02' } }; } } } as unknown as DataSource;
    const svcBad = new ManagerAccountingDailySettlementService(dsBad, new ManagerAccountingDailySettlementRepository());
    await assert.rejects(() => svcBad.listSettlements(LIB_ID, {}, { actorId: ACTOR_ID }), ManagerAccountingDailySettlementValidationException);
  });

  it('U30: locks before KPI read, subtracts sibling shift totals (no 2x), includes retainedFloatMinor, and validates shift allowlist', async () => {
    const order: string[] = [];
    let insertParams: unknown[] = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('pg_advisory_xact_lock')) order.push('lock');
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FOR UPDATE')) return [];
        if (sql.includes('LOWER(shift_name) <> LOWER')) {
          return [{ cash_sum: '300000', upi_sum: '100000', card_sum: '50000', bank_sum: '0', exp_sum: '10000' }];
        }
        if (sql.includes('WITH currency_ref AS')) {
          order.push('kpi');
          return [{ currency: 'INR', totalCashCollectedMinor: '500000', totalUpiCollectedMinor: '200000', totalCardCollectedMinor: '50000', totalBankCollectedMinor: '100000', totalExpensesMinor: '50000', pendingCount: 0, settledCount: 0 }];
        }
        if (sql.includes('INSERT INTO public.admin_daily_settlements')) {
          insertParams = params;
          return [];
        }
        if (sql.includes('FROM public.admin_daily_settlements') && sql.includes('id = $2::uuid')) {
          return [mockSettlementRow({ shiftName: 'Evening', cashCollectedMinor: '200000', upiCollectedMinor: '100000', expensesPaidMinor: '40000', expectedClosingCashMinor: '160000', actualHandoverCashMinor: '100000', retainedFloatMinor: '60000', differenceMinor: '0' })];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerAccountingDailySettlementService(ds, new ManagerAccountingDailySettlementRepository());

    await assert.rejects(
      () => service.settleShift(LIB_ID, 'ArbitraryShift', { actualHandoverCashMinor: 100 }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingDailySettlementValidationException,
    );

    const res = await service.settleShift(
      LIB_ID,
      'Evening',
      { openingCashMinor: 0, actualHandoverCashMinor: 100000, retainedFloatMinor: 60000, settlementDate: '2026-12-21' },
      { actorId: ACTOR_ID, branchId: BRANCH_ID },
    );
    assert.deepEqual(order, ['lock', 'kpi']);
    assert.equal(insertParams[8], '200000'); // 500k - 300k sibling
    assert.equal(insertParams[9], '100000'); // 200k - 100k sibling
    assert.equal(insertParams[10], '0'); // 50k - 50k card sibling
    assert.equal(insertParams[11], '100000'); // bank intact
    assert.equal(insertParams[12], '40000'); // 50k - 10k expense sibling
    assert.equal(insertParams[13], '160000'); // expected
    assert.equal(insertParams[14], '100000'); // actual handover
    assert.equal(insertParams[15], '60000'); // retained float
    assert.equal(insertParams[16], '0'); // (100k + 60k) - 160k = 0!
    assert.equal(res.data.status, 'PENDING_APPROVAL');
  });
});
