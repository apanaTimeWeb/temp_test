// RESPONSIBILITY: Concern-split read repository for TENANT_DB admin_daily_settlements (Rule 7, Rule 0G, Rule 29, Rule 41, Rule 82A).
// FLOW: AdminAccountingDailySettlementService -> AdminAccountingDailySettlementReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import { queryDailySettlementKpis } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-kpi.helper.js';
import {
  escapeLikePattern,
  mapSettlementRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-row.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingDailySettlementDomain,
  AdminAccountingDailySettlementKpisDomain,
  AdminAccountingServerCashbookSummary,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import type {
  SettlementKpiFilters,
  SettlementListFilters,
  SettlementListResult,
  SettlementRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-types/admin-accounting-daily-settlement.types.js';

const SELECT_COLUMNS = `s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
  COALESCE(b.name, '') AS branch_name, s.settlement_date::text AS settlement_date,
  s.shift_name, s.manager_id::text AS manager_id, s.manager_name,
  s.opening_cash_minor::text AS opening_cash_minor, s.cash_collected_minor::text AS cash_collected_minor,
  s.upi_collected_minor::text AS upi_collected_minor, s.expenses_paid_minor::text AS expenses_paid_minor,
  s.expected_closing_cash_minor::text AS expected_closing_cash_minor,
  s.actual_handover_cash_minor::text AS actual_handover_cash_minor,
  s.difference_minor::text AS difference_minor, s.currency, s.bank_deposit_slip_url,
  s.bank_reference_number, s.manager_notes, s.admin_notes, s.status,
  s.discrepancy_reason, s.resolution_action, s.approved_by, s.approved_at, s.created_at`;

const FROM_JOIN = `FROM public.admin_daily_settlements s
  LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL`;

@Injectable()
export class AdminAccountingDailySettlementReadRepository {
  /** [Scope: TENANT_DB] Verifies a branch belongs to the authenticated library and is not soft-deleted. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok?: number }>;
    return rows.length > 0;
  }

  /** [Scope: TENANT_DB] Lists daily settlements with pagination, filters, and escaped LIKE search. */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: SettlementListFilters,
  ): Promise<SettlementListResult> {
    const page = filters?.page && filters.page >= 1 ? filters.page : 1;
    const limit = filters?.limit && filters.limit >= 1 && filters.limit <= 100 ? filters.limit : 50;
    const offset = (page - 1) * limit;
    const searchPattern = filters?.search?.trim() ? `%${escapeLikePattern(filters.search.trim())}%` : null;
    const params: unknown[] = [libraryId, branchId ?? null, filters?.status ?? null, filters?.startDate ?? null, filters?.endDate ?? null, searchPattern];
    const whereClause = `WHERE s.library_id = $1::uuid
       AND ($2::uuid IS NULL OR s.branch_id = $2::uuid)
       AND ($3::text IS NULL OR s.status::text = $3::text)
       AND ($4::date IS NULL OR s.settlement_date >= $4::date)
       AND ($5::date IS NULL OR s.settlement_date <= $5::date)
       AND ($6::text IS NULL OR s.manager_name ILIKE $6::text ESCAPE '\\' OR s.shift_name ILIKE $6::text ESCAPE '\\' OR s.bank_reference_number ILIKE $6::text ESCAPE '\\' OR b.name ILIKE $6::text ESCAPE '\\')
       AND s.deleted_at IS NULL`;

    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total ${FROM_JOIN} ${whereClause}`, params) as Promise<Array<{ total?: number }>>,
      manager.query(
        `SELECT ${SELECT_COLUMNS} ${FROM_JOIN} ${whereClause}
         ORDER BY s.settlement_date DESC, s.created_at DESC, s.id DESC LIMIT $7 OFFSET $8`,
        [...params, limit, offset],
      ) as Promise<SettlementRow[]>,
    ]);
    return { items: rows.map(mapSettlementRow), total: Number(countRows[0]?.total ?? 0) };
  }

  /** [Scope: TENANT_DB] Loads a single non-deleted settlement scoped by library and optional branch. */
  async getById(
    manager: EntityManager,
    libraryId: string,
    settlementId: string,
    branchId?: string,
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    const rows = (await manager.query(
      `SELECT ${SELECT_COLUMNS} ${FROM_JOIN}
       WHERE s.library_id = $1::uuid AND s.id = $2::uuid AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL`,
      [libraryId, settlementId, branchId ?? null],
    )) as SettlementRow[];
    return rows[0] ? mapSettlementRow(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Locks and loads a single settlement row inside an active transaction (Rule 41). */
  async getByIdForUpdate(
    manager: EntityManager,
    libraryId: string,
    settlementId: string,
    branchId?: string,
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    const rows = (await manager.query(
      `SELECT ${SELECT_COLUMNS} ${FROM_JOIN}
       WHERE s.library_id = $1::uuid AND s.id = $2::uuid AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL
       FOR UPDATE OF s`,
      [libraryId, settlementId, branchId ?? null],
    )) as SettlementRow[];
    return rows[0] ? mapSettlementRow(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Aggregates daily settlement KPIs in the tenant's business timezone with per-currency grouping (Rule 71, Rule 82A). */
  getKpis(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: SettlementKpiFilters,
  ): Promise<AdminAccountingDailySettlementKpisDomain> {
    return queryDailySettlementKpis(manager, libraryId, branchId, filters);
  }

  /** [Scope: TENANT_DB] Derives server-verified cashbook totals from admin_payments & approved cash admin_expenses (AD-U24-B02). */
  async getServerCashbookSummary(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    settlementDate: string,
    currency: string,
    client: { openingCashMinor: string | number; cashCollectedMinor: string | number; expensesPaidMinor: string | number; actualHandoverCashMinor: string | number },
  ): Promise<AdminAccountingServerCashbookSummary> {
    const resolvedCurrency = (currency || ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY).trim().toUpperCase();
    const [tzRows, payRows, expRows] = await Promise.all([
      manager.query(
        `SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $2::text) AS tz`,
        [libraryId, ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE],
      ) as Promise<Array<{ tz?: string | null }>>,
      manager.query(
        `SELECT
           COUNT(*)::int AS payment_count,
           COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)) FILTER (WHERE UPPER(p.mode) = 'CASH'), 0)::text AS cash_collected_minor,
           COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)) FILTER (WHERE UPPER(p.mode) = 'UPI'), 0)::text AS upi_collected_minor,
           COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)) FILTER (WHERE UPPER(p.mode) IN ('UPI', 'CARD', 'BANK')), 0)::text AS digital_collected_minor
         FROM public.admin_payments p
         WHERE p.library_id = $1::uuid AND p.branch_id = $2::uuid
           AND p.payment_date = $3::date AND UPPER(p.currency) = $4::text
           AND p.status IN ('PAID', 'COMPLETED') AND p.deleted_at IS NULL`,
        [libraryId, branchId, settlementDate, resolvedCurrency],
      ) as Promise<Array<{ payment_count?: number; cash_collected_minor?: string; upi_collected_minor?: string; digital_collected_minor?: string }>>,
      manager.query(
        `SELECT
           COUNT(*)::int AS expense_count,
           COALESCE(SUM(e.amount_minor), 0)::text AS cash_expenses_minor
         FROM public.admin_expenses e
         WHERE e.library_id = $1::uuid AND e.branch_id = $2::uuid
           AND e.expense_date = $3::date AND UPPER(e.currency) = $4::text
           AND UPPER(e.mode) = 'CASH' AND e.status = 'APPROVED' AND e.deleted_at IS NULL`,
        [libraryId, branchId, settlementDate, resolvedCurrency],
      ) as Promise<Array<{ expense_count?: number; cash_expenses_minor?: string }>>,
    ]);
    const cashCollectedMinor = BigInt(payRows[0]?.cash_collected_minor ?? '0');
    const upiCollectedMinor = BigInt(payRows[0]?.upi_collected_minor ?? '0');
    const digitalCollectedMinor = BigInt(payRows[0]?.digital_collected_minor ?? '0');
    const cashExpensesMinor = BigInt(expRows[0]?.cash_expenses_minor ?? '0');
    const paymentCount = Number(payRows[0]?.payment_count ?? 0);
    const expenseCount = Number(expRows[0]?.expense_count ?? 0);
    const expectedClosing = BigInt(client.openingCashMinor) + cashCollectedMinor - cashExpensesMinor;
    const difference = BigInt(client.actualHandoverCashMinor) - expectedClosing;
    return {
      settlementDate,
      timezone: tzRows[0]?.tz?.trim() || ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE,
      currency: resolvedCurrency,
      cashCollectedMinor: cashCollectedMinor.toString(),
      upiCollectedMinor: upiCollectedMinor.toString(),
      digitalCollectedMinor: digitalCollectedMinor.toString(),
      cashExpensesMinor: cashExpensesMinor.toString(),
      expectedClosingCashMinor: expectedClosing.toString(),
      differenceMinor: difference.toString(),
      cashVarianceMinor: (BigInt(client.cashCollectedMinor) - cashCollectedMinor).toString(),
      expensesVarianceMinor: (BigInt(client.expensesPaidMinor) - cashExpensesMinor).toString(),
      paymentCount,
      expenseCount,
      hasServerRecords: paymentCount > 0 || expenseCount > 0,
    };
  }
}
