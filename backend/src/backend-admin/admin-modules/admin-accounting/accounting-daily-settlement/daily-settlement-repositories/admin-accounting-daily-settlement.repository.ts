// RESPONSIBILITY: Repository for TENANT_DB admin_daily_settlements (Rule 7).
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

interface SettlementRow {
  id: string; gym_id: string; branch_id: string; settlement_date: string; shift_name: string;
  manager_id: string; manager_name: string | null; opening_cash_minor: string; cash_collected_minor: string;
  upi_collected_minor: string; expenses_paid_minor: string; expected_closing_cash_minor: string;
  actual_handover_cash_minor: string; difference_minor: string; currency: string;
  bank_deposit_slip_url: string | null; bank_reference_number: string | null;
  manager_notes: string | null; admin_notes: string | null; status: string;
  resolution_action: string | null; approved_by: string | null; approved_at: Date | string | null; created_at: Date | string;
}

@Injectable()
export class AdminAccountingDailySettlementRepository {
  private mapRow(r: SettlementRow): AdminAccountingDailySettlementDomain {
    return {
      id: r.id,
      gymId: r.gym_id,
      branchId: r.branch_id,
      settlementDate: r.settlement_date,
      shiftName: r.shift_name,
      managerId: r.manager_id,
      managerName: r.manager_name,
      openingCashMinor: String(r.opening_cash_minor),
      cashCollectedMinor: String(r.cash_collected_minor),
      upiCollectedMinor: String(r.upi_collected_minor),
      expensesPaidMinor: String(r.expenses_paid_minor),
      expectedClosingCashMinor: String(r.expected_closing_cash_minor),
      actualHandoverCashMinor: String(r.actual_handover_cash_minor),
      differenceMinor: String(r.difference_minor),
      currency: r.currency,
      bankDepositSlipUrl: r.bank_deposit_slip_url,
      bankReferenceNumber: r.bank_reference_number,
      managerNotes: r.manager_notes,
      adminNotes: r.admin_notes,
      status: r.status,
      resolutionAction: r.resolution_action,
      approvedBy: r.approved_by,
      approvedAt: r.approved_at ? (r.approved_at instanceof Date ? r.approved_at.toISOString() : String(r.approved_at)) : null,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
  }

  /**
   * [Scope: TENANT_DB] Lists daily settlements for tenant/branch.
   */
  async listByGymId(manager: EntityManager, gymId: string, branchId?: string): Promise<AdminAccountingDailySettlementDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, settlement_date::text AS settlement_date,
              shift_name, manager_id::text AS manager_id, manager_name, opening_cash_minor::text AS opening_cash_minor,
              cash_collected_minor::text AS cash_collected_minor, upi_collected_minor::text AS upi_collected_minor,
              expenses_paid_minor::text AS expenses_paid_minor, expected_closing_cash_minor::text AS expected_closing_cash_minor,
              actual_handover_cash_minor::text AS actual_handover_cash_minor, difference_minor::text AS difference_minor,
              currency, bank_deposit_slip_url, bank_reference_number, manager_notes, admin_notes,
              status, resolution_action, approved_by, approved_at, created_at
       FROM public.admin_daily_settlements
       WHERE gym_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY settlement_date DESC, created_at DESC LIMIT 200`,
      [gymId, branchId ?? null],
    )) as SettlementRow[];
    return rows.map((r) => this.mapRow(r));
  }

  /**
   * [Scope: TENANT_DB] Loads single settlement by ID.
   */
  async getById(manager: EntityManager, gymId: string, settlementId: string): Promise<AdminAccountingDailySettlementDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, settlement_date::text AS settlement_date,
              shift_name, manager_id::text AS manager_id, manager_name, opening_cash_minor::text AS opening_cash_minor,
              cash_collected_minor::text AS cash_collected_minor, upi_collected_minor::text AS upi_collected_minor,
              expenses_paid_minor::text AS expenses_paid_minor, expected_closing_cash_minor::text AS expected_closing_cash_minor,
              actual_handover_cash_minor::text AS actual_handover_cash_minor, difference_minor::text AS difference_minor,
              currency, bank_deposit_slip_url, bank_reference_number, manager_notes, admin_notes,
              status, resolution_action, approved_by, approved_at, created_at
       FROM public.admin_daily_settlements
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, settlementId],
    )) as SettlementRow[];
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Aggregates daily settlement KPIs for a gym/branch.
   */
  async getKpis(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
  ): Promise<{
    totalSettlements: number;
    pendingApprovalCount: number;
    approvedCount: number;
    discrepancyCount: number;
    totalCashCollectedMinor: string;
    totalUpiCollectedMinor: string;
    totalDifferenceMinor: string;
    currency: string;
  }> {
    const rows = (await manager.query(
      `SELECT
         COUNT(*)::int AS total_settlements,
         COUNT(*) FILTER (WHERE status = 'PENDING_APPROVAL')::int AS pending_approval_count,
         COUNT(*) FILTER (WHERE status = 'APPROVED')::int AS approved_count,
         COUNT(*) FILTER (WHERE status = 'DISCREPANCY_FLAGGED')::int AS discrepancy_count,
         COALESCE(SUM(cash_collected_minor), 0)::text AS total_cash_collected_minor,
         COALESCE(SUM(upi_collected_minor), 0)::text AS total_upi_collected_minor,
         COALESCE(SUM(difference_minor), 0)::text AS total_difference_minor
       FROM public.admin_daily_settlements
       WHERE gym_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL`,
      [gymId, branchId ?? null],
    )) as Array<{
      total_settlements: number;
      pending_approval_count: number;
      approved_count: number;
      discrepancy_count: number;
      total_cash_collected_minor: string;
      total_upi_collected_minor: string;
      total_difference_minor: string;
    }>;
    const r = rows[0] ?? {
      total_settlements: 0,
      pending_approval_count: 0,
      approved_count: 0,
      discrepancy_count: 0,
      total_cash_collected_minor: '0',
      total_upi_collected_minor: '0',
      total_difference_minor: '0',
    };
    return {
      totalSettlements: r.total_settlements,
      pendingApprovalCount: r.pending_approval_count,
      approvedCount: r.approved_count,
      discrepancyCount: r.discrepancy_count,
      totalCashCollectedMinor: r.total_cash_collected_minor,
      totalUpiCollectedMinor: r.total_upi_collected_minor,
      totalDifferenceMinor: r.total_difference_minor,
      currency: 'INR',
    };
  }

  /**
   * [Scope: TENANT_DB] Creates a daily cash settlement record and computes expected closing & difference server-side.
   */
  async createSettlement(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; settlementDate: string; shiftName: string; managerId: string;
      managerName: string | null; openingCashMinor: number; cashCollectedMinor: number; upiCollectedMinor: number;
      expensesPaidMinor: number; actualHandoverCashMinor: number; currency: string;
      bankDepositSlipUrl: string | null; bankReferenceNumber: string | null; managerNotes: string | null;
    },
  ): Promise<AdminAccountingDailySettlementDomain> {
    const expectedClosing = input.openingCashMinor + input.cashCollectedMinor - input.expensesPaidMinor;
    const difference = input.actualHandoverCashMinor - expectedClosing;
    const rows = (await manager.query(
      `INSERT INTO public.admin_daily_settlements
        (id, gym_id, branch_id, settlement_date, shift_name, manager_id, manager_name, opening_cash_minor,
         cash_collected_minor, upi_collected_minor, expenses_paid_minor, expected_closing_cash_minor,
         actual_handover_cash_minor, difference_minor, currency, bank_deposit_slip_url, bank_reference_number,
         manager_notes, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6::uuid, $7, $8::bigint,
               $9::bigint, $10::bigint, $11::bigint, $12::bigint,
               $13::bigint, $14::bigint, $15, $16, $17, $18, 'PENDING_APPROVAL', 0)
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, settlement_date::text AS settlement_date,
                 shift_name, manager_id::text AS manager_id, manager_name, opening_cash_minor::text AS opening_cash_minor,
                 cash_collected_minor::text AS cash_collected_minor, upi_collected_minor::text AS upi_collected_minor,
                 expenses_paid_minor::text AS expenses_paid_minor, expected_closing_cash_minor::text AS expected_closing_cash_minor,
                 actual_handover_cash_minor::text AS actual_handover_cash_minor, difference_minor::text AS difference_minor,
                 currency, bank_deposit_slip_url, bank_reference_number, manager_notes, admin_notes,
                 status, resolution_action, approved_by, approved_at, created_at`,
      [
        randomUUID(), input.gymId, input.branchId, input.settlementDate, input.shiftName, input.managerId,
        input.managerName, String(input.openingCashMinor), String(input.cashCollectedMinor), String(input.upiCollectedMinor),
        String(input.expensesPaidMinor), String(expectedClosing), String(input.actualHandoverCashMinor), String(difference),
        input.currency, input.bankDepositSlipUrl, input.bankReferenceNumber, input.managerNotes,
      ],
    )) as SettlementRow[];
    if (!rows[0]) throw new Error('SETTLEMENT_INSERT_EMPTY_RESULT');
    return this.mapRow(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Verifies and approves/flags a settlement record.
   */
  async verifySettlement(
    manager: EntityManager,
    gymId: string,
    settlementId: string,
    input: { status: string; resolutionAction: string | null; approvedBy: string; adminNotes: string | null },
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    const rows = (await manager.query(
      `UPDATE public.admin_daily_settlements
       SET status = $3,
           resolution_action = COALESCE($4, resolution_action),
           approved_by = $5,
           approved_at = clock_timestamp(),
           admin_notes = COALESCE($6, admin_notes),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id, settlement_date::text AS settlement_date,
                 shift_name, manager_id::text AS manager_id, manager_name, opening_cash_minor::text AS opening_cash_minor,
                 cash_collected_minor::text AS cash_collected_minor, upi_collected_minor::text AS upi_collected_minor,
                 expenses_paid_minor::text AS expenses_paid_minor, expected_closing_cash_minor::text AS expected_closing_cash_minor,
                 actual_handover_cash_minor::text AS actual_handover_cash_minor, difference_minor::text AS difference_minor,
                 currency, bank_deposit_slip_url, bank_reference_number, manager_notes, admin_notes,
                 status, resolution_action, approved_by, approved_at, created_at`,
      [gymId, settlementId, input.status, input.resolutionAction, input.approvedBy, input.adminNotes],
    )) as SettlementRow[];
    return rows[0] ? this.mapRow(rows[0]) : null;
  }
}
