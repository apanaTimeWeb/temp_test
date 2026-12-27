// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager daily cash settlements (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerAccountingDailySettlementRepository -> ManagerAccountingDailySettlementRepositoryBase -> PostgreSQL

import {
  MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY,
  MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE,
  MANAGER_DAILY_SETTLEMENT_STATUS_ALIAS_MAP,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import { ManagerAccountingDailySettlementMapper } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
  ManagerDailySettlementShiftOptionDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementKpiRow,
  ManagerDailySettlementListFilters,
  ManagerDailySettlementListResult,
  ManagerDailySettlementRow,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

const SETTLEMENT_SELECT_COLS = `
  id::text AS id, branch_id::text AS "branchId", settlement_date::text AS "settlementDate",
  shift_name AS "shiftName", manager_id::text AS "managerId", manager_name AS "managerName",
  opening_cash_minor::text AS "openingCashMinor", cash_collected_minor::text AS "cashCollectedMinor",
  upi_collected_minor::text AS "upiCollectedMinor",
  COALESCE(card_collected_minor, 0)::text AS "cardCollectedMinor",
  COALESCE(bank_collected_minor, 0)::text AS "bankCollectedMinor",
  expenses_paid_minor::text AS "expensesPaidMinor",
  expected_closing_cash_minor::text AS "expectedClosingCashMinor",
  actual_handover_cash_minor::text AS "actualHandoverCashMinor",
  COALESCE(retained_float_minor, 0)::text AS "retainedFloatMinor",
  difference_minor::text AS "differenceMinor", currency, bank_deposit_slip_url AS "bankDepositSlipUrl",
  bank_reference_number AS "bankReferenceNumber", manager_notes AS "managerNotes", status::text AS status`;

/**
 * [Scope: TENANT_DB] Read queries for admin_daily_settlements, admin_payments, admin_expenses, branches, and tenant timezone.
 */
export abstract class ManagerAccountingDailySettlementRepositoryBase {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok?: number }>;
    return rows.length > 0;
  }

  async resolveDefaultBranchId(manager: EntityManager, libraryId: string): Promise<string | undefined> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    return rows[0]?.id;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [libraryId, MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string }>;
    return rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE }).format(new Date());
  }

  async listSettlements(
    manager: EntityManager,
    libraryId: string,
    query: ManagerDailySettlementListFilters,
  ): Promise<ManagerDailySettlementListResult> {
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
    if (query.status) {
      const mapped = MANAGER_DAILY_SETTLEMENT_STATUS_ALIAS_MAP[query.status];
      params.push([...mapped]);
      where += ` AND status::text = ANY($${params.length}::text[])`;
    }
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const offset = (page - 1) * limit;

    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_daily_settlements WHERE ${where}`, params) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT ${SETTLEMENT_SELECT_COLS} FROM public.admin_daily_settlements
          WHERE ${where} ORDER BY settlement_date DESC, created_at DESC, id DESC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerDailySettlementRow[]>,
    ]);
    return {
      items: rows.map((row) => ManagerAccountingDailySettlementMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  async getSettlementById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<ManagerDailySettlementDomain | undefined> {
    const rows = (await manager.query(
      `SELECT ${SETTLEMENT_SELECT_COLS} FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL LIMIT 1`,
      [libraryId, id, branchId ?? null],
    )) as ManagerDailySettlementRow[];
    return rows[0] ? ManagerAccountingDailySettlementMapper.toDomain(rows[0]) : undefined;
  }

  async listActiveShifts(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerDailySettlementShiftOptionDomain[]> {
    const params: unknown[] = [libraryId];
    let branchSql = '';
    if (branchId) {
      params.push(branchId);
      branchSql = ` AND branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT id::text AS id, name, COALESCE(start_time, '') AS "startTime", COALESCE(end_time, '') AS "endTime"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND active = true AND deleted_at IS NULL${branchSql}
        ORDER BY start_time ASC, name ASC, id ASC`,
      params,
    )) as ManagerDailySettlementShiftOptionDomain[];
    return rows.map((r) => ({ id: r.id, name: r.name, startTime: r.startTime, endTime: r.endTime }));
  }

  async resolveActorDisplayName(
    manager: EntityManager,
    actorId: string,
  ): Promise<string | null> {
    const trimmed = actorId?.trim() ?? '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
      return trimmed || null;
    }
    const rows = (await manager.query(
      `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(username), ''), NULLIF(BTRIM(email), '')) AS "displayName"
         FROM public.users
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [trimmed],
    )) as Array<{ displayName?: string | null }>;
    return rows[0]?.displayName?.trim() || null;
  }

  /**
   * Aggregates CASH, UPI, CARD, BANK collections including held security deposits filtered by explicit d.mode
   * (migration 1796600000165), cash expenses, and cash refunds (MGR-27.1, MGR-27.3, U30-B01/B05).
   * Supports cumulative allDates=true mode and splits PENDING_APPROVAL vs DISCREPANCY_FLAGGED counts.
   */
  async getKpis(
    manager: EntityManager,
    libraryId: string,
    query: ManagerDailySettlementListFilters,
  ): Promise<ManagerDailySettlementKpisDomain> {
    const useAllDates = Boolean(query.allDates) && !query.date;
    const params: unknown[] = [libraryId];
    let targetDate: string | null = null;
    if (!useAllDates) {
      targetDate = query.date ? query.date.slice(0, 10) : await this.resolveTenantBusinessDate(manager, libraryId);
      params.push(targetDate);
    }
    const dateCond = (col: string) => (useAllDates ? '' : ` AND ${col} = $2::date`);
    let branchFilter = '';
    let depBranchFilter = '';
    if (query.branchId) {
      params.push(query.branchId);
      const bIdx = `$${params.length}::uuid`;
      branchFilter = ` AND branch_id = ${bIdx}`;
      depBranchFilter = ` AND d.branch_id = ${bIdx}`;
    }
    params.push(MANAGER_DAILY_SETTLEMENT_DEFAULT_CURRENCY);
    const curIdx = `$${params.length}::text`;
    const rows = (await manager.query(
      `WITH currency_ref AS (
        SELECT COALESCE(
          (SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid${dateCond('payment_date')} AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')${branchFilter} ORDER BY created_at DESC, id DESC LIMIT 1),
          (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid${dateCond('expense_date')} AND deleted_at IS NULL AND status::text = 'APPROVED'${branchFilter} ORDER BY created_at DESC, id DESC LIMIT 1),
          ${curIdx}
        ) AS code
      )
      SELECT
        currency_ref.code AS currency,
        (COALESCE((SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::bigint FROM public.admin_payments WHERE library_id = $1::uuid${dateCond('payment_date')} AND mode = 'CASH' AND currency = currency_ref.code AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL${branchFilter}), 0)
         + COALESCE((SELECT SUM(d.deposit_amount_minor)::bigint FROM public.admin_security_deposits d
            WHERE d.library_id = $1::uuid${dateCond('d.collected_date')} AND d.status::text = 'HELD' AND d.currency = currency_ref.code AND d.deleted_at IS NULL${depBranchFilter}
              AND UPPER(COALESCE(d.mode, 'CASH')) = 'CASH'), 0))::text AS "totalCashCollectedMinor",
        (COALESCE((SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::bigint FROM public.admin_payments WHERE library_id = $1::uuid${dateCond('payment_date')} AND mode = 'UPI' AND currency = currency_ref.code AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL${branchFilter}), 0)
         + COALESCE((SELECT SUM(d.deposit_amount_minor)::bigint FROM public.admin_security_deposits d
            WHERE d.library_id = $1::uuid${dateCond('d.collected_date')} AND d.status::text = 'HELD' AND d.currency = currency_ref.code AND d.deleted_at IS NULL${depBranchFilter}
              AND UPPER(COALESCE(d.mode, 'CASH')) = 'UPI'), 0))::text AS "totalUpiCollectedMinor",
        (COALESCE((SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::bigint FROM public.admin_payments WHERE library_id = $1::uuid${dateCond('payment_date')} AND mode = 'CARD' AND currency = currency_ref.code AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL${branchFilter}), 0)
         + COALESCE((SELECT SUM(d.deposit_amount_minor)::bigint FROM public.admin_security_deposits d
            WHERE d.library_id = $1::uuid${dateCond('d.collected_date')} AND d.status::text = 'HELD' AND d.currency = currency_ref.code AND d.deleted_at IS NULL${depBranchFilter}
              AND UPPER(COALESCE(d.mode, 'CASH')) = 'CARD'), 0))::text AS "totalCardCollectedMinor",
        (COALESCE((SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::bigint FROM public.admin_payments WHERE library_id = $1::uuid${dateCond('payment_date')} AND mode = 'BANK' AND currency = currency_ref.code AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL${branchFilter}), 0)
         + COALESCE((SELECT SUM(d.deposit_amount_minor)::bigint FROM public.admin_security_deposits d
            WHERE d.library_id = $1::uuid${dateCond('d.collected_date')} AND d.status::text = 'HELD' AND d.currency = currency_ref.code AND d.deleted_at IS NULL${depBranchFilter}
              AND UPPER(COALESCE(d.mode, 'CASH')) = 'BANK'), 0))::text AS "totalBankCollectedMinor",
        (COALESCE((SELECT SUM(amount_minor)::bigint FROM public.admin_expenses WHERE library_id = $1::uuid${dateCond('expense_date')} AND mode = 'CASH' AND currency = currency_ref.code AND status::text = 'APPROVED' AND deleted_at IS NULL${branchFilter}), 0)
         + COALESCE((SELECT SUM(refund_amount_minor)::bigint FROM public.admin_refunds WHERE library_id = $1::uuid${dateCond('processed_date')} AND UPPER(TRIM(payment_method)) = 'CASH' AND currency = currency_ref.code AND status::text IN ('PROCESSED', 'DISBURSED') AND deleted_at IS NULL${branchFilter}), 0))::text AS "totalExpensesMinor",
        COALESCE((SELECT COUNT(*) FILTER (WHERE status::text IN ('PENDING_APPROVAL', 'DISCREPANCY_FLAGGED'))::int FROM public.admin_daily_settlements WHERE library_id = $1::uuid${dateCond('settlement_date')} AND deleted_at IS NULL${branchFilter}), 0) AS "pendingCount",
        COALESCE((SELECT COUNT(*) FILTER (WHERE status::text = 'PENDING_APPROVAL')::int FROM public.admin_daily_settlements WHERE library_id = $1::uuid${dateCond('settlement_date')} AND deleted_at IS NULL${branchFilter}), 0) AS "pendingApprovalCount",
        COALESCE((SELECT COUNT(*) FILTER (WHERE status::text = 'DISCREPANCY_FLAGGED')::int FROM public.admin_daily_settlements WHERE library_id = $1::uuid${dateCond('settlement_date')} AND deleted_at IS NULL${branchFilter}), 0) AS "discrepancyCount",
        COALESCE((SELECT COUNT(*) FILTER (WHERE status::text = 'APPROVED')::int FROM public.admin_daily_settlements WHERE library_id = $1::uuid${dateCond('settlement_date')} AND deleted_at IS NULL${branchFilter}), 0) AS "settledCount"
      FROM currency_ref`,
      params,
    )) as ManagerDailySettlementKpiRow[];

    return ManagerAccountingDailySettlementMapper.toKpisDomain(rows[0]);
  }
}
