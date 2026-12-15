// RESPONSIBILITY: Repository for TENANT_DB admin_daily_settlements (Rule 7).
// FLOW: AdminAccountingDailySettlementRepository -> AdminAccountingDailySettlementRepositoryBase -> PostgreSQL (admin_daily_settlements)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

export interface SettlementRow {
  id: string; library_id: string; branch_id: string; branch_name?: string | null; settlement_date: string; shift_name: string;
  manager_id: string; manager_name: string | null; opening_cash_minor: string; cash_collected_minor: string;
  upi_collected_minor: string; expenses_paid_minor: string; expected_closing_cash_minor: string;
  actual_handover_cash_minor: string; difference_minor: string; currency: string;
  bank_deposit_slip_url: string | null; bank_reference_number: string | null;
  manager_notes: string | null; admin_notes: string | null; status: string;
  discrepancy_reason?: string | null; resolution_action: string | null; approved_by: string | null; approved_at: Date | string | null; created_at: Date | string;
}

export abstract class AdminAccountingDailySettlementRepositoryBase {
  protected mapRow(r: SettlementRow): AdminAccountingDailySettlementDomain {
    return {
      id: r.id,
      libraryId: r.library_id,
      branchId: r.branch_id,
      branchName: r.branch_name ?? '',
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
      discrepancyReason: r.discrepancy_reason ?? null,
      resolutionAction: r.resolution_action,
      approvedBy: r.approved_by,
      approvedAt: r.approved_at ? (r.approved_at instanceof Date ? r.approved_at.toISOString() : String(r.approved_at)) : null,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
  }


  /**
   * [Scope: TENANT_DB] Lists daily settlements for tenant/branch with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: { page?: number; limit?: number; status?: string; startDate?: string; endDate?: string; search?: string },
  ): Promise<{ items: AdminAccountingDailySettlementDomain[]; total: number }> {
    const page = filters?.page && filters.page >= 1 ? filters.page : 1;
    const limit = filters?.limit && filters.limit >= 1 && filters.limit <= 100 ? filters.limit : 50;
    const offset = (page - 1) * limit;
    const searchPattern = filters?.search?.trim() ? `%${filters.search.trim()}%` : null;
    const params: unknown[] = [
      libraryId,
      branchId ?? null,
      filters?.status ?? null,
      filters?.startDate ?? null,
      filters?.endDate ?? null,
      searchPattern,
    ];
    const fromClause = `FROM public.admin_daily_settlements s
       LEFT JOIN public.branches b
         ON b.id = s.branch_id
        AND b.library_id = s.library_id
        AND b.deleted_at IS NULL`;
    const whereClause = `WHERE s.library_id = $1::uuid
       AND ($2::uuid IS NULL OR s.branch_id = $2::uuid)
       AND ($3::text IS NULL OR s.status::text = $3::text)
       AND ($4::date IS NULL OR s.settlement_date >= $4::date)
       AND ($5::date IS NULL OR s.settlement_date <= $5::date)
       AND (
         $6::text IS NULL
         OR s.manager_name ILIKE $6::text
         OR s.shift_name ILIKE $6::text
         OR s.bank_reference_number ILIKE $6::text
         OR b.name ILIKE $6::text
       )
       AND s.deleted_at IS NULL`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${fromClause} ${whereClause}`,
      params,
    )) as Array<{ total?: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
              COALESCE(b.name, '') AS branch_name, s.settlement_date::text AS settlement_date,
              s.shift_name, s.manager_id::text AS manager_id, s.manager_name, s.opening_cash_minor::text AS opening_cash_minor,
              s.cash_collected_minor::text AS cash_collected_minor, s.upi_collected_minor::text AS upi_collected_minor,
              s.expenses_paid_minor::text AS expenses_paid_minor, s.expected_closing_cash_minor::text AS expected_closing_cash_minor,
              s.actual_handover_cash_minor::text AS actual_handover_cash_minor, s.difference_minor::text AS difference_minor,
              s.currency, s.bank_deposit_slip_url, s.bank_reference_number, s.manager_notes, s.admin_notes,
              s.status, s.discrepancy_reason, s.resolution_action, s.approved_by, s.approved_at, s.created_at
       ${fromClause}
       ${whereClause}
       ORDER BY s.settlement_date DESC, s.created_at DESC LIMIT $7 OFFSET $8`,
      [...params, limit, offset],
    )) as SettlementRow[];
    return { items: rows.map((r) => this.mapRow(r)), total };
  }


  /**
   * [Scope: TENANT_DB] Loads single settlement by ID.
   */
  async getById(manager: EntityManager, libraryId: string, settlementId: string, branchId?: string): Promise<AdminAccountingDailySettlementDomain | null> {
    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
              COALESCE(b.name, '') AS branch_name, s.settlement_date::text AS settlement_date,
              s.shift_name, s.manager_id::text AS manager_id, s.manager_name, s.opening_cash_minor::text AS opening_cash_minor,
              s.cash_collected_minor::text AS cash_collected_minor, s.upi_collected_minor::text AS upi_collected_minor,
              s.expenses_paid_minor::text AS expenses_paid_minor, s.expected_closing_cash_minor::text AS expected_closing_cash_minor,
              s.actual_handover_cash_minor::text AS actual_handover_cash_minor, s.difference_minor::text AS difference_minor,
              s.currency, s.bank_deposit_slip_url, s.bank_reference_number, s.manager_notes, s.admin_notes,
              s.status, s.discrepancy_reason, s.resolution_action, s.approved_by, s.approved_at, s.created_at
       FROM public.admin_daily_settlements s
       LEFT JOIN public.branches b
         ON b.id = s.branch_id
        AND b.library_id = s.library_id
        AND b.deleted_at IS NULL
       WHERE s.library_id = $1::uuid AND s.id = $2::uuid AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL`,
      [libraryId, settlementId, branchId ?? null],
    )) as SettlementRow[];
    return rows[0] ? this.mapRow(rows[0]) : null;
  }


  /**
   * [Scope: TENANT_DB] Aggregates daily settlement KPIs for a gym/branch.
   */
  async getKpis(
    manager: EntityManager,
    libraryId: string,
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
         COALESCE(SUM(difference_minor), 0)::text AS total_difference_minor,
         COALESCE(MAX(currency), 'INR') AS currency
       FROM public.admin_daily_settlements
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL`,
      [libraryId, branchId ?? null],
    )) as Array<{
      total_settlements: number;
      pending_approval_count: number;
      approved_count: number;
      discrepancy_count: number;
      total_cash_collected_minor: string;
      total_upi_collected_minor: string;
      total_difference_minor: string;
      currency?: string | null;
    }>;
    const r = rows[0] ?? {
      total_settlements: 0,
      pending_approval_count: 0,
      approved_count: 0,
      discrepancy_count: 0,
      total_cash_collected_minor: '0',
      total_upi_collected_minor: '0',
      total_difference_minor: '0',
      currency: 'INR',
    };
    return {
      totalSettlements: r.total_settlements,
      pendingApprovalCount: r.pending_approval_count,
      approvedCount: r.approved_count,
      discrepancyCount: r.discrepancy_count,
      totalCashCollectedMinor: r.total_cash_collected_minor,
      totalUpiCollectedMinor: r.total_upi_collected_minor,
      totalDifferenceMinor: r.total_difference_minor,
      currency: r.currency ?? 'INR',
    };
  }
}
