// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, tenant isolation, BigInt math, branch check, FOR UPDATE, audit/outbox, KPIs, DTO validation, and PG error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { HttpStatus } from '@nestjs/common';

import type { DataSource, EntityManager } from 'typeorm';

import {
  AdminAccountingSettlementActorRequiredException,
  AdminAccountingSettlementBranchNotFoundException,
  AdminAccountingSettlementConflictException,
  AdminAccountingSettlementDatabaseUnavailableException,
  AdminAccountingSettlementInvalidDateRangeException,
  AdminAccountingSettlementTransactionFailedException,
  AdminAccountingSettlementValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-exceptions/admin-accounting-daily-settlement.exceptions.js';
import { AdminDailySettlementStatus } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.js';
import { mapAdminAccountingDailySettlementListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-rag.mapper.js';
import { AdminAccountingDailySettlementMapper } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement.mapper.js';
import { escapeLikePattern } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-row.mapper.js';
import { AdminAccountingDailySettlementRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement.repository.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';
import { ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-tests/fixtures/admin-accounting-daily-settlement-8states.fixture.js';
import { createAdminAccountingDailySettlementHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-tests/harness/admin-accounting-daily-settlement.harness.js';

import type { AdminAccountingDailySettlementRecordEntity } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MANAGER_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '99999999-9999-4999-8999-999999999999';
const SETTLEMENT_ID = '44444444-4444-4444-8444-444444444444';

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SETTLEMENT_ID,
    library_id: LIBRARY_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Main Center',
    settlement_date: '2026-12-13',
    shift_name: 'Morning Shift',
    manager_id: MANAGER_ID,
    manager_name: 'Ravi',
    opening_cash_minor: '10000',
    cash_collected_minor: '50000',
    upi_collected_minor: '25000',
    expenses_paid_minor: '5000',
    expected_closing_cash_minor: '55000',
    actual_handover_cash_minor: '54500',
    difference_minor: '-500',
    currency: 'INR',
    bank_deposit_slip_url: null,
    bank_reference_number: null,
    manager_notes: null,
    admin_notes: null,
    status: 'PENDING_APPROVAL',
    discrepancy_reason: null,
    resolution_action: null,
    approved_by: null,
    approved_at: null,
    created_at: '2026-12-13T10:00:00.000Z',
    ...overrides,
  };
}

describe('AdminAccountingDailySettlement unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES.empty.total, 0);
    const meta = createAdminAccountingDailySettlementHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and sensitive fields in RAG projection and escapes LIKE wildcards', () => {
    const rag = mapAdminAccountingDailySettlementListToRag([
      { id: SETTLEMENT_ID, settlementDate: '2026-12-13', shiftName: 'Morning', email: 'a@b.com', pan: 'ABCDE1234F', bankAccountNumber: '123456', accessToken: 'tok' },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-accounting-daily-settlement');
    assert.equal(rag[0].title, '2026-12-13 Morning');
    for (const forbidden of ['email', 'pan', 'bankAccountNumber', 'accessToken']) {
      assert.equal(forbidden in rag[0].metadata, false);
    }
    assert.equal(escapeLikePattern('50%_off\\now'), '50\\%\\_off\\\\now');
  });

  it('maps entity discrepancyReason via AdminAccountingDailySettlementMapper.toDomain', () => {
    const entity = {
      id: SETTLEMENT_ID, libraryId: LIBRARY_ID, branchId: BRANCH_ID, settlementDate: '2026-12-13', shiftName: 'Evening',
      managerId: MANAGER_ID, managerName: 'Ravi', openingCashMinor: '0', cashCollectedMinor: '100', upiCollectedMinor: '0',
      expensesPaidMinor: '0', expectedClosingCashMinor: '100', actualHandoverCashMinor: '90', differenceMinor: '-10',
      currency: 'INR', bankDepositSlipUrl: null, bankReferenceNumber: null, managerNotes: null, adminNotes: null,
      status: AdminDailySettlementStatus.DISCREPANCY_FLAGGED, discrepancyReason: 'CASH_SHORTAGE', resolutionAction: null,
      approvedBy: null, approvedAt: null, createdAt: new Date('2026-12-13T10:00:00.000Z'),
    } as AdminAccountingDailySettlementRecordEntity;
    const mapped = AdminAccountingDailySettlementMapper.toDomain(entity);
    assert.equal(mapped.discrepancyReason, 'CASH_SHORTAGE');
    assert.equal(mapped.createdAt, '2026-12-13T10:00:00.000Z');
    const roundTrip = AdminAccountingDailySettlementMapper.toEntity(mapped);
    assert.equal(roundTrip.id, SETTLEMENT_ID);
    assert.equal(roundTrip.status, AdminDailySettlementStatus.DISCREPANCY_FLAGGED);
    assert.equal(roundTrip.discrepancyReason, 'CASH_SHORTAGE');
    assert.equal(roundTrip.createdAt.toISOString(), '2026-12-13T10:00:00.000Z');
  });

  it('fails closed on missing/invalid libraryId, unavailable DataSource, and inverted date range', async () => {
    const service = new AdminAccountingDailySettlementService(undefined, new AdminAccountingDailySettlementRepository());
    await assert.rejects(() => service.listSettlements(undefined), (e: unknown) => e instanceof AdminAccountingSettlementValidationException);
    await assert.rejects(() => service.listSettlements(LIBRARY_ID), (e: unknown) => e instanceof AdminAccountingSettlementDatabaseUnavailableException);
    await assert.rejects(
      () => service.listSettlements(LIBRARY_ID, undefined, { startDate: '2026-12-20', endDate: '2026-12-10' }),
      (e: unknown) => e instanceof AdminAccountingSettlementInvalidDateRangeException,
    );
  });

  it('rejects cross-tenant branchId before inserting settlement', async () => {
    const calls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        calls.push(sql);
        if (sql.includes('FROM public.branches')) return [];
        throw new Error('should not insert');
      },
    } as unknown as EntityManager;
    const service = new AdminAccountingDailySettlementService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingDailySettlementRepository());
    await assert.rejects(
      () => service.createSettlement(LIBRARY_ID, {
        branchId: BRANCH_ID, settlementDate: '2026-12-13', shiftName: 'Morning Shift', managerId: MANAGER_ID,
        openingCashMinor: 10000, cashCollectedMinor: 50000, upiCollectedMinor: 25000, expensesPaidMinor: 5000, actualHandoverCashMinor: 54500, currency: 'INR',
      }, ACTOR_ID),
      (e: unknown) => e instanceof AdminAccountingSettlementBranchNotFoundException,
    );
    assert.equal(calls.some((s) => s.includes('INSERT INTO public.admin_daily_settlements')), false);
  });

  it('creates settlement with BigInt math, qualified RETURNING tenant predicate, audit log, and outbox event', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('INSERT INTO public.admin_daily_settlements')) return [makeRow()];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminAccountingDailySettlementService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingDailySettlementRepository());
    const res = await service.createSettlement(LIBRARY_ID, {
      branchId: BRANCH_ID, settlementDate: '2026-12-13', shiftName: 'Morning Shift', managerId: MANAGER_ID,
      openingCashMinor: 10000, cashCollectedMinor: 50000, upiCollectedMinor: 25000, expensesPaidMinor: 5000, actualHandoverCashMinor: 54500, currency: 'INR',
    }, ACTOR_ID, 'ADMIN');

    assert.equal(res.statusCode, HttpStatus.CREATED);
    const insertCall = calls.find((c) => c.sql.includes('INSERT INTO public.admin_daily_settlements'));
    assert.ok(insertCall);
    assert.match(insertCall.sql, /b\.library_id\s*=\s*public\.admin_daily_settlements\.library_id/);
    assert.equal(insertCall.params?.[11], '55000');
    assert.equal(insertCall.params?.[13], '-500');
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.ok(outbox);
    assert.equal(outbox.params?.[2], 'ACCOUNTING.DAILY_SETTLEMENT.CREATED');
  });

  it('rejects invalid URL protocol, bad date format, and returns field-level validationErrors', async () => {
    const service = new AdminAccountingDailySettlementService({ isInitialized: true, manager: {} } as unknown as DataSource, new AdminAccountingDailySettlementRepository());
    await assert.rejects(
      () => service.createSettlement(LIBRARY_ID, {
        branchId: BRANCH_ID, settlementDate: '13-12-2026', shiftName: 'Morning Shift', managerId: MANAGER_ID,
        openingCashMinor: 0, cashCollectedMinor: 0, upiCollectedMinor: 0, expensesPaidMinor: 0, actualHandoverCashMinor: 0,
        bankDepositSlipUrl: 'javascript:alert(1)',
      }, ACTOR_ID),
      (e: unknown) => {
        if (!(e instanceof AdminAccountingSettlementValidationException)) return false;
        const fields = (e.validationErrors ?? []).map((v) => v.field);
        return fields.includes('settlementDate') && fields.includes('bankDepositSlipUrl');
      },
    );
  });

  it('returns complete Rule 82A KPIs preserving legacy fields and lists with deterministic tie-breaker', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('WITH tenant_tz')) {
          return [{
            total_settlements: 4, pending_approval_count: 1, approved_count: 2, discrepancy_count: 1,
            total_cash_collected_minor: '90000', total_upi_collected_minor: '40000', total_difference_minor: '-500',
            expected_cash_minor: '55000', cleared_cash_minor: '30000', pending_handover_minor: '25000', discrepancy_shortage_minor: '500',
            currency: 'INR',
          }];
        }
        if (sql.includes('COUNT(*)')) return [{ total: 30 }];
        return [makeRow({ status: 'APPROVED', approved_by: ACTOR_ID })];
      },
    } as unknown as EntityManager;
    const service = new AdminAccountingDailySettlementService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingDailySettlementRepository());

    const kpis = await service.getKpis(LIBRARY_ID, BRANCH_ID);
    assert.equal(kpis.data.expectedCashMinor, '55000');
    assert.equal(kpis.data.clearedCashMinor, '30000');
    assert.equal(kpis.data.pendingHandoverMinor, '25000');
    assert.equal(kpis.data.discrepancyShortageMinor, '500');
    assert.equal(kpis.data.totalPendingCount, 1);
    assert.equal(kpis.data.totalFlaggedCount, 1);
    assert.equal(kpis.data.totalCashCollectedMinor, '90000');

    const listed = await service.listSettlements(LIBRARY_ID, BRANCH_ID, { page: 2, limit: 10, search: '50%' });
    assert.equal(listed.meta?.total, 30);
    assert.ok(queries.some((q) => q.includes('s.settlement_date DESC, s.created_at DESC, s.id DESC')));
    assert.ok(queries.some((q) => q.includes("ESCAPE '\\'")));
  });

  it('requires trusted actorId, locks row FOR UPDATE, ignores spoofed approvedBy, and writes audit/outbox on verify', async () => {
    const serviceNoActor = new AdminAccountingDailySettlementService({ isInitialized: true, manager: {} } as unknown as DataSource, new AdminAccountingDailySettlementRepository());
    await assert.rejects(
      () => serviceNoActor.verifySettlement(LIBRARY_ID, SETTLEMENT_ID, { status: 'APPROVED', approvedBy: 'SPOOFED' }, BRANCH_ID, undefined),
      (e: unknown) => e instanceof AdminAccountingSettlementActorRequiredException,
    );

    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('UPDATE public.admin_daily_settlements')) {
          return [[makeRow({ status: 'DISCREPANCY_FLAGGED', discrepancy_reason: 'CASH_SHORTAGE', resolution_action: 'DEDUCT_SALARY', actual_handover_cash_minor: '52000', difference_minor: '-3000', approved_by: ACTOR_ID })], 1];
        }
        if (sql.includes('FOR UPDATE OF s')) return [makeRow()];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminAccountingDailySettlementService(ds, new AdminAccountingDailySettlementRepository());
    const result = await service.verifySettlement(
      LIBRARY_ID, SETTLEMENT_ID,
      { status: 'DISCREPANCY_FLAGGED', resolutionAction: 'DEDUCT_SALARY', discrepancyReason: 'CASH_SHORTAGE', verifiedCashAmount: 52000, approvedBy: 'SPOOFED_ADMIN', adminNotes: 'Short by 30 INR' },
      BRANCH_ID, ACTOR_ID, 'ADMIN',
    );
    assert.equal(result.data.approvedBy, ACTOR_ID);
    assert.equal(result.data.discrepancyReason, 'CASH_SHORTAGE');
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF s')));
    const updateCall = calls.find((c) => c.sql.includes('UPDATE public.admin_daily_settlements'));
    assert.equal(updateCall?.params?.[4], ACTOR_ID);
    assert.equal(updateCall?.params?.[7], 'CASH_SHORTAGE');
    assert.equal(updateCall?.params?.[8], 52000);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params?.[2], 'ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED');
  });

  it('rejects re-verifying APPROVED settlement with 409 and maps DB 23505/22P02/unknown errors safely', async () => {
    const approvedManager = { query: async () => [makeRow({ status: 'APPROVED' })] } as unknown as EntityManager;
    const serviceApproved = new AdminAccountingDailySettlementService({ isInitialized: true, manager: approvedManager } as unknown as DataSource, new AdminAccountingDailySettlementRepository());
    await assert.rejects(
      () => serviceApproved.verifySettlement(LIBRARY_ID, SETTLEMENT_ID, { status: 'APPROVED' }, BRANCH_ID, ACTOR_ID),
      (e: unknown) => e instanceof AdminAccountingSettlementConflictException,
    );

    const dupManager = { query: async () => { throw Object.assign(new Error('SECRET_SQL'), { code: '23505' }); } } as unknown as EntityManager;
    const badUuidManager = { query: async () => { throw Object.assign(new Error('SECRET_SQL'), { code: '22P02' }); } } as unknown as EntityManager;
    const rawErrManager = { query: async () => { throw new Error('postgres://secret-stack'); } } as unknown as EntityManager;
    await assert.rejects(() => new AdminAccountingDailySettlementService({ isInitialized: true, manager: dupManager } as unknown as DataSource, new AdminAccountingDailySettlementRepository()).getKpis(LIBRARY_ID), (e: unknown) => e instanceof AdminAccountingSettlementConflictException);
    await assert.rejects(() => new AdminAccountingDailySettlementService({ isInitialized: true, manager: badUuidManager } as unknown as DataSource, new AdminAccountingDailySettlementRepository()).getKpis(LIBRARY_ID), (e: unknown) => e instanceof AdminAccountingSettlementValidationException);
    await assert.rejects(
      () => new AdminAccountingDailySettlementService({ isInitialized: true, manager: rawErrManager } as unknown as DataSource, new AdminAccountingDailySettlementRepository()).getKpis(LIBRARY_ID),
      (e: unknown) => e instanceof AdminAccountingSettlementTransactionFailedException && !String(e.getResponse()).includes('secret-stack'),
    );
  });
});
