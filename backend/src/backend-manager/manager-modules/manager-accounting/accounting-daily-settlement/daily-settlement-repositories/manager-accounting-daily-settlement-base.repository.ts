// RESPONSIBILITY: Parameterized SQL repository for manager daily cash settlements (admin_daily_settlements).
// FLOW: ManagerAccountingDailySettlementRepository -> ManagerAccountingDailySettlementRepositoryBase -> PostgreSQL (admin_daily_settlements, admin_payments, admin_expenses)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';

/**
 * [Scope: TENANT_DB] manager-accounting-daily-settlement-base.repository implementation.
 */
export abstract class ManagerAccountingDailySettlementRepositoryBase {
  async listSettlements(
    manager: EntityManager,
    libraryId: string,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ManagerDailySettlementDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (query.date) {
      params.push(query.date.slice(0, 10));
      where += ` AND settlement_date = $${params.length}::date`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND status = $${params.length}`;
    }

    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", settlement_date::text AS "settlementDate",
        shift_name AS "shiftName", manager_id AS "managerId", manager_name AS "managerName",
        opening_cash_minor::int AS "openingCashMinor",
        cash_collected_minor::int AS "cashCollectedMinor",
        upi_collected_minor::int AS "upiCollectedMinor",
        expenses_paid_minor::int AS "expensesPaidMinor",
        expected_closing_cash_minor::int AS "expectedClosingCashMinor",
        actual_handover_cash_minor::int AS "actualHandoverCashMinor",
        difference_minor::int AS "differenceMinor",
        currency, bank_deposit_slip_url AS "bankDepositSlipUrl",
        bank_reference_number AS "bankReferenceNumber",
        manager_notes AS "managerNotes", status
       FROM public.admin_daily_settlements
      WHERE ${where}
      ORDER BY settlement_date DESC, created_at DESC`,
      params,
    )) as ManagerDailySettlementDomain[];

    return rows;
  }


  async getKpis(
    manager: EntityManager,
    libraryId: string,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ManagerDailySettlementKpisDomain> {
    const targetDate = query.date ? query.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const params: unknown[] = [libraryId, targetDate];
    let branchFilter = '';
    if (query.branchId) {
      params.push(query.branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }

    const rows = (await manager.query(
      `SELECT
        COALESCE((
          SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::int
            FROM public.admin_payments
           WHERE library_id = $1::uuid AND payment_date = $2::date AND mode = 'CASH'
             AND status::text IN ('PAID', 'SUCCESS') AND deleted_at IS NULL${branchFilter}
        ), 0) AS "totalCashCollectedMinor",
        COALESCE((
          SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::int
            FROM public.admin_payments
           WHERE library_id = $1::uuid AND payment_date = $2::date AND mode <> 'CASH'
             AND status::text IN ('PAID', 'SUCCESS') AND deleted_at IS NULL${branchFilter}
        ), 0) AS "totalUpiCollectedMinor",
        COALESCE((
          SELECT SUM(amount_minor)::int
            FROM public.admin_expenses
           WHERE library_id = $1::uuid AND expense_date = $2::date AND mode = 'CASH'
             AND status::text <> 'REJECTED' AND deleted_at IS NULL${branchFilter}
        ), 0) AS "totalExpensesMinor",
        COALESCE((
          SELECT COUNT(*) FILTER (WHERE status::text IN ('PENDING', 'VARIANCE'))::int
            FROM public.admin_daily_settlements
           WHERE library_id = $1::uuid AND settlement_date = $2::date AND deleted_at IS NULL${branchFilter}
        ), 0) AS "pendingCount",
        COALESCE((
          SELECT COUNT(*) FILTER (WHERE status::text IN ('SUBMITTED', 'APPROVED', 'SETTLED'))::int
            FROM public.admin_daily_settlements
           WHERE library_id = $1::uuid AND settlement_date = $2::date AND deleted_at IS NULL${branchFilter}
        ), 0) AS "settledCount"`,
      params,
    )) as Array<{
      totalCashCollectedMinor: number;
      totalUpiCollectedMinor: number;
      totalExpensesMinor: number;
      pendingCount: number;
      settledCount: number;
    }>;

    const r = rows[0] ?? {
      totalCashCollectedMinor: 0,
      totalUpiCollectedMinor: 0,
      totalExpensesMinor: 0,
      pendingCount: 0,
      settledCount: 0,
    };

    return {
      ...r,
      netExpectedCashMinor: Math.max(0, r.totalCashCollectedMinor - r.totalExpensesMinor),
    };
  }
}
