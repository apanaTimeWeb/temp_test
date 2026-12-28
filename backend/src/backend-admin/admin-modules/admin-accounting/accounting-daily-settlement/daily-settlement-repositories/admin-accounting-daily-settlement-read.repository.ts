// RESPONSIBILITY: Concern-split read repository for TENANT_DB admin_daily_settlements (Rule 7, Rule 0G, Rule 29, Rule 41, Rule 82A).
// FLOW: AdminAccountingDailySettlementService -> AdminAccountingDailySettlementReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { queryServerCashbookSummary } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-cashbook.helper.js';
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
  s.upi_collected_minor::text AS upi_collected_minor,
  COALESCE(s.card_collected_minor, 0)::text AS card_collected_minor,
  COALESCE(s.bank_collected_minor, 0)::text AS bank_collected_minor,
  s.expenses_paid_minor::text AS expenses_paid_minor,
  s.expected_closing_cash_minor::text AS expected_closing_cash_minor,
  s.actual_handover_cash_minor::text AS actual_handover_cash_minor,
  COALESCE(s.retained_float_minor, 0)::text AS retained_float_minor,
  s.difference_minor::text AS difference_minor, s.currency, s.bank_deposit_slip_url,
  s.bank_reference_number, s.manager_notes, s.admin_notes, s.status,
  s.discrepancy_reason, s.resolution_action,
  CASE
    WHEN s.approved_by ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      COALESCE(
        (SELECT NULLIF(TRIM(st.name), '') FROM public.admin_staff st WHERE st.library_id = s.library_id AND (st.id::text = s.approved_by OR st.master_user_id::text = s.approved_by) AND st.deleted_at IS NULL LIMIT 1),
        (SELECT NULLIF(TRIM(u.display_name), '') FROM public.users u WHERE u.id::text = s.approved_by AND u.deleted_at IS NULL LIMIT 1),
        s.approved_by
      )
    ELSE s.approved_by
  END AS approved_by,
  s.approved_at, s.created_at`;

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

  /** [Scope: MASTER_GLOBAL] Resolves display name for a verified actor UUID without leaking raw SQL into services (Rule 7). */
  async findActorDisplayName(manager: EntityManager, actorId: string): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT NULLIF(TRIM(display_name), '') AS name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<{ name?: string | null }>;
    return rows[0]?.name ?? null;
  }

  /** [Scope: TENANT_DB] Resolves linked master_user_id for a staff manager UUID so maker-checker blocks both IDs (FIN-06). */
  async findStaffMasterUserId(manager: EntityManager, libraryId: string, managerId: string): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT master_user_id::text AS master_user_id
         FROM public.admin_staff
        WHERE library_id = $1::uuid AND (id = $2::uuid OR master_user_id = $2::uuid) AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, managerId],
    )) as Array<{ master_user_id?: string | null }>;
    return rows[0]?.master_user_id ?? null;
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

  /** [Scope: TENANT_DB] Derives server-verified cashbook totals including cash deposits and cash refunds (AD-U24-B02, S15 #3). */
  getServerCashbookSummary(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    settlementDate: string,
    currency: string,
    client: { openingCashMinor: string | number; cashCollectedMinor: string | number; expensesPaidMinor: string | number; actualHandoverCashMinor: string | number; retainedFloatMinor?: string | number },
  ): Promise<AdminAccountingServerCashbookSummary> {
    return queryServerCashbookSummary(manager, libraryId, branchId, settlementDate, currency, client);
  }
}
