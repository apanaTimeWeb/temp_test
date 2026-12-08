// RESPONSIBILITY: Parameterized SQL repository for manager daily cash settlements (admin_daily_settlements).
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';

@Injectable()
export class ManagerAccountingDailySettlementRepository {
  async listSettlements(
    manager: EntityManager,
    gymId: string,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ManagerDailySettlementDomain[]> {
    const params: unknown[] = [gymId];
    let where = `gym_id = $1::uuid AND deleted_at IS NULL`;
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
    gymId: string,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ManagerDailySettlementKpisDomain> {
    const targetDate = query.date ? query.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const params: unknown[] = [gymId, targetDate];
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
           WHERE gym_id = $1::uuid AND payment_date = $2::date AND mode = 'CASH'
             AND status IN ('PAID', 'SUCCESS') AND deleted_at IS NULL${branchFilter}
        ), 0) AS "totalCashCollectedMinor",
        COALESCE((
          SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::int
            FROM public.admin_payments
           WHERE gym_id = $1::uuid AND payment_date = $2::date AND mode <> 'CASH'
             AND status IN ('PAID', 'SUCCESS') AND deleted_at IS NULL${branchFilter}
        ), 0) AS "totalUpiCollectedMinor",
        COALESCE((
          SELECT SUM(amount_minor)::int
            FROM public.admin_expenses
           WHERE gym_id = $1::uuid AND expense_date = $2::date AND mode = 'CASH'
             AND status <> 'REJECTED' AND deleted_at IS NULL${branchFilter}
        ), 0) AS "totalExpensesMinor",
        COALESCE((
          SELECT COUNT(*) FILTER (WHERE status IN ('PENDING', 'VARIANCE'))::int
            FROM public.admin_daily_settlements
           WHERE gym_id = $1::uuid AND settlement_date = $2::date AND deleted_at IS NULL${branchFilter}
        ), 0) AS "pendingCount",
        COALESCE((
          SELECT COUNT(*) FILTER (WHERE status IN ('SUBMITTED', 'APPROVED', 'SETTLED'))::int
            FROM public.admin_daily_settlements
           WHERE gym_id = $1::uuid AND settlement_date = $2::date AND deleted_at IS NULL${branchFilter}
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

  async settleShift(
    manager: EntityManager,
    gymId: string,
    shiftName: string,
    dto: SettleManagerShiftDto,
  ): Promise<ManagerDailySettlementDomain> {
    const settlementDate = dto.settlementDate ? dto.settlementDate.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const kpis = await this.getKpis(manager, gymId, { branchId: dto.branchId, date: settlementDate });
    const opening = dto.openingCashMinor ?? 0;
    const expectedClosing = opening + kpis.totalCashCollectedMinor - kpis.totalExpensesMinor;
    const diff = dto.actualHandoverCashMinor - expectedClosing;
    const status = diff === 0 ? 'SUBMITTED' : 'VARIANCE';

    const existing = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND LOWER(shift_name) = LOWER($4) AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, dto.branchId, settlementDate, shiftName],
    )) as Array<{ id: string }>;

    let id: string;
    if (existing[0]) {
      id = existing[0].id;
      await manager.query(
        `UPDATE public.admin_daily_settlements
            SET manager_id = COALESCE($3::uuid, manager_id),
                manager_name = COALESCE($4, manager_name),
                opening_cash_minor = $5::bigint,
                cash_collected_minor = $6::bigint,
                upi_collected_minor = $7::bigint,
                expenses_paid_minor = $8::bigint,
                expected_closing_cash_minor = $9::bigint,
                actual_handover_cash_minor = $10::bigint,
                difference_minor = $11::bigint,
                bank_deposit_slip_url = COALESCE($12, bank_deposit_slip_url),
                bank_reference_number = COALESCE($13, bank_reference_number),
                manager_notes = COALESCE($14, manager_notes),
                status = $15,
                updated_at = NOW()
          WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [
          gymId,
          id,
          dto.managerId ?? null,
          dto.managerName?.trim() ?? null,
          opening,
          kpis.totalCashCollectedMinor,
          kpis.totalUpiCollectedMinor,
          kpis.totalExpensesMinor,
          expectedClosing,
          dto.actualHandoverCashMinor,
          diff,
          dto.bankDepositSlipUrl?.trim() ?? null,
          dto.bankReferenceNumber?.trim() ?? null,
          dto.managerNotes?.trim() ?? null,
          status,
        ],
      );
    } else {
      id = randomUUID();
      await manager.query(
        `INSERT INTO public.admin_daily_settlements (
          id, gym_id, branch_id, settlement_date, shift_name, manager_id, manager_name,
          opening_cash_minor, cash_collected_minor, upi_collected_minor, expenses_paid_minor,
          expected_closing_cash_minor, actual_handover_cash_minor, difference_minor, currency,
          bank_deposit_slip_url, bank_reference_number, manager_notes, status
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6::uuid, $7,
          $8::bigint, $9::bigint, $10::bigint, $11::bigint,
          $12::bigint, $13::bigint, $14::bigint, 'INR',
          $15, $16, $17, $18
        )`,
        [
          id,
          gymId,
          dto.branchId,
          settlementDate,
          shiftName.trim(),
          dto.managerId ?? null,
          dto.managerName?.trim() || 'Branch Manager',
          opening,
          kpis.totalCashCollectedMinor,
          kpis.totalUpiCollectedMinor,
          kpis.totalExpensesMinor,
          expectedClosing,
          dto.actualHandoverCashMinor,
          diff,
          dto.bankDepositSlipUrl?.trim() ?? null,
          dto.bankReferenceNumber?.trim() ?? null,
          dto.managerNotes?.trim() ?? null,
          status,
        ],
      );
    }

    const list = await this.listSettlements(manager, gymId, { branchId: dto.branchId, date: settlementDate });
    return list.find((s) => s.id === id)!;
  }
}
