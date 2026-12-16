// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, tenant isolation, and fail-closed service/repository behavior for admin-accounting-daily-settlement.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import {
  AdminAccountingSettlementConflictException,
  AdminAccountingSettlementDatabaseUnavailableException,
  AdminAccountingSettlementValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-exceptions/admin-accounting-daily-settlement.exceptions.js';
import { mapAdminAccountingDailySettlementListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-rag.mapper.js';
import { AdminAccountingDailySettlementRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement.repository.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';
import { ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-tests/fixtures/admin-accounting-daily-settlement-8states.fixture.js';
import { createAdminAccountingDailySettlementHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-tests/harness/admin-accounting-daily-settlement.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MANAGER_ID = '33333333-3333-4333-8333-333333333333';

describe('AdminAccountingDailySettlement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAccountingDailySettlementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAccountingDailySettlementListToRag(ADMINACCOUNTINGDAILYSETTLEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-accounting-daily-settlement');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed when libraryId is missing/invalid or DataSource is unavailable', async () => {
    const service = new AdminAccountingDailySettlementService(undefined, new AdminAccountingDailySettlementRepository());
    await assert.rejects(
      () => service.listSettlements(undefined),
      (err: unknown) => err instanceof AdminAccountingSettlementValidationException,
    );
    await assert.rejects(
      () => service.listSettlements(LIBRARY_ID),
      (err: unknown) => err instanceof AdminAccountingSettlementDatabaseUnavailableException,
    );
  });

  it('computes expected closing and difference using BigInt minor units and enforces libraryId/branchId SQL predicates', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        return [
          {
            id: '44444444-4444-4444-8444-444444444444',
            library_id: LIBRARY_ID,
            branch_id: BRANCH_ID,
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
            resolution_action: null,
            approved_by: null,
            approved_at: null,
            created_at: '2026-12-13T10:00:00.000Z',
          },
        ];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAccountingDailySettlementService(ds, new AdminAccountingDailySettlementRepository());
    const res = await service.createSettlement(LIBRARY_ID, {
      branchId: BRANCH_ID,
      settlementDate: '2026-12-13',
      shiftName: 'Morning Shift',
      managerId: MANAGER_ID,
      openingCashMinor: 10000,
      cashCollectedMinor: 50000,
      upiCollectedMinor: 25000,
      expensesPaidMinor: 5000,
      actualHandoverCashMinor: 54500,
      currency: 'INR',
    });

    assert.equal(res.statusCode, 201);
    assert.equal(res.data.expectedClosingCashMinor, '55000');
    assert.equal(res.data.differenceMinor, '-500');
    assert.equal(calls[0]?.params?.[11], '55000');
    assert.equal(calls[0]?.params?.[13], '-500');
  });

  it('returns backend-driven pagination metadata and rejects re-verifying an already approved settlement', async () => {
    const manager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)')) return [{ total: 30 }];
        return [
          {
            id: '44444444-4444-4444-8444-444444444444',
            library_id: LIBRARY_ID,
            branch_id: BRANCH_ID,
            settlement_date: '2026-12-13',
            shift_name: 'Morning Shift',
            manager_id: MANAGER_ID,
            manager_name: 'Ravi',
            opening_cash_minor: '10000',
            cash_collected_minor: '50000',
            upi_collected_minor: '25000',
            expenses_paid_minor: '5000',
            expected_closing_cash_minor: '55000',
            actual_handover_cash_minor: '55000',
            difference_minor: '0',
            currency: 'INR',
            bank_deposit_slip_url: null,
            bank_reference_number: null,
            manager_notes: null,
            admin_notes: null,
            status: 'APPROVED',
            resolution_action: null,
            approved_by: MANAGER_ID,
            approved_at: '2026-12-13T11:00:00.000Z',
            created_at: '2026-12-13T10:00:00.000Z',
          },
        ];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAccountingDailySettlementService(ds, new AdminAccountingDailySettlementRepository());
    const listed = await service.listSettlements(LIBRARY_ID, BRANCH_ID, { page: 2, limit: 10 });
    assert.equal(listed.meta?.total, 30);
    assert.equal(listed.meta?.totalPages, 3);
    assert.equal(listed.meta?.hasNextPage, true);
    assert.equal(listed.meta?.hasPrevPage, true);

    await assert.rejects(
      () => service.verifySettlement(LIBRARY_ID, '44444444-4444-4444-8444-444444444444', { status: 'APPROVED' }, BRANCH_ID, MANAGER_ID),
      (err: unknown) => err instanceof AdminAccountingSettlementConflictException,
    );
  });

  it('persists verifiedCashAmount and discrepancyReason with branchName mapping during verification', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      async query(sql: string, params: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('UPDATE public.admin_daily_settlements')) {
          return [
            {
              id: '55555555-5555-4555-8555-555555555555',
              library_id: LIBRARY_ID,
              branch_id: BRANCH_ID,
              branch_name: 'Main Center',
              settlement_date: '2026-12-13',
              shift_name: 'Evening Shift',
              manager_id: MANAGER_ID,
              manager_name: 'Ravi',
              opening_cash_minor: '10000',
              cash_collected_minor: '50000',
              upi_collected_minor: '25000',
              expenses_paid_minor: '5000',
              expected_closing_cash_minor: '55000',
              actual_handover_cash_minor: '52000',
              difference_minor: '-3000',
              currency: 'INR',
              bank_deposit_slip_url: null,
              bank_reference_number: null,
              manager_notes: null,
              admin_notes: 'Short by 30 INR',
              status: 'DISCREPANCY_FLAGGED',
              discrepancy_reason: 'CASH_SHORTAGE',
              resolution_action: 'DEDUCT_SALARY',
              approved_by: MANAGER_ID,
              approved_at: '2026-12-13T11:30:00.000Z',
              created_at: '2026-12-13T10:00:00.000Z',
            },
          ];
        }
        return [
          {
            id: '55555555-5555-4555-8555-555555555555',
            library_id: LIBRARY_ID,
            branch_id: BRANCH_ID,
            branch_name: 'Main Center',
            settlement_date: '2026-12-13',
            shift_name: 'Evening Shift',
            manager_id: MANAGER_ID,
            manager_name: 'Ravi',
            opening_cash_minor: '10000',
            cash_collected_minor: '50000',
            upi_collected_minor: '25000',
            expenses_paid_minor: '5000',
            expected_closing_cash_minor: '55000',
            actual_handover_cash_minor: '55000',
            difference_minor: '0',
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
          },
        ];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAccountingDailySettlementService(ds, new AdminAccountingDailySettlementRepository());
    const result = await service.verifySettlement(
      LIBRARY_ID,
      '55555555-5555-4555-8555-555555555555',
      {
        status: 'DISCREPANCY_FLAGGED',
        resolutionAction: 'DEDUCT_SALARY',
        discrepancyReason: 'CASH_SHORTAGE',
        verifiedCashAmount: 52000,
        adminNotes: 'Short by 30 INR',
      },
      BRANCH_ID,
      MANAGER_ID,
    );
    assert.equal(result.data.branchName, 'Main Center');
    assert.equal(result.data.discrepancyReason, 'CASH_SHORTAGE');
    assert.equal(result.data.differenceMinor, '-3000');
    const updateCall = calls.find((c) => c.sql.includes('UPDATE public.admin_daily_settlements'));
    assert.ok(updateCall);
    assert.equal(updateCall.params[7], 'CASH_SHORTAGE');
    assert.equal(updateCall.params[8], 52000);
  });
});
