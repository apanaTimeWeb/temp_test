// RESPONSIBILITY: Concern-split read repository for TENANT_DB admin_expenses & admin_expense_categories (Rule 7, Rule 0G, Rule 29, Rule 41).
// FLOW: AdminAccountingExpensesService -> AdminAccountingExpensesReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { queryExpenseKpis } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-kpi.helper.js';
import {
  escapeLikePattern,
  mapExpenseCategoryRow,
  mapExpenseRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-row.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
  AdminAccountingExpensesKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import type {
  ExpenseCategoryRow,
  ExpenseKpiFilters,
  ExpenseListFilters,
  ExpenseListResult,
  ExpenseRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-types/admin-accounting-expenses.types.js';

const UUID_REGEX = `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`;
const resolveActorNameExpr = (col: string): string => `COALESCE(
  (SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st
    WHERE st.library_id = e.library_id AND st.deleted_at IS NULL AND ${col} ~* '${UUID_REGEX}'
      AND (st.id::text = ${col} OR st.master_user_id::text = ${col}) LIMIT 1),
  (SELECT NULLIF(BTRIM(u.display_name), '') FROM public.users u
    WHERE u.deleted_at IS NULL AND ${col} ~* '${UUID_REGEX}' AND u.id::text = ${col} LIMIT 1),
  ${col})`;

const EXPENSE_RAW_COLUMNS = `e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id,
  COALESCE(b.name, '') AS branch_name, e.expense_date::text AS expense_date,
  e.category_id::text AS category_id, e.category_name, e.description, e.amount_minor::text AS amount_minor,
  e.currency, e.paid_by, e.mode, e.vendor_name, e.voucher_no, e.receipt_url, e.is_petty_cash_request,
  e.requested_by, e.status, e.rejection_reason, e.approved_by, e.approved_at, e.notes, e.created_at`;

const EXPENSE_ALIASED_COLUMNS = `e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id,
  COALESCE(b.name, '') AS branch_name, e.expense_date::text AS expense_date,
  e.category_id::text AS category_id, e.category_name, e.description, e.amount_minor::text AS amount_minor,
  e.currency, e.paid_by, e.mode, e.vendor_name, e.voucher_no, e.receipt_url, e.is_petty_cash_request,
  ${resolveActorNameExpr('e.requested_by')} AS requested_by, e.status, e.rejection_reason,
  ${resolveActorNameExpr('e.approved_by')} AS approved_by, e.approved_at, e.notes, e.created_at`;

const FROM_JOIN = `FROM public.admin_expenses e
  LEFT JOIN public.branches b ON b.id = e.branch_id AND b.library_id = e.library_id AND b.deleted_at IS NULL`;

@Injectable()
export class AdminAccountingExpensesReadRepository {
  /** [Scope: TENANT_DB] Verifies a branch belongs to the authenticated library and is not soft-deleted. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as unknown[];
    return rows.length > 0;
  }

  /** [Scope: MASTER_DB] Resolves a non-deleted actor display name by UUID for audit display snapshots. */
  async findActorDisplayName(manager: EntityManager, actorId: string): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT NULLIF(BTRIM(display_name), '') AS display_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<{ display_name?: string | null }>;
    return rows[0]?.display_name ?? null;
  }

  /** [Scope: TENANT_DB] Resolves an active, non-deleted expense category owned by the tenant. */
  async findActiveCategoryById(
    manager: EntityManager,
    libraryId: string,
    categoryId: string,
  ): Promise<{ id: string; name: string } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name
       FROM public.admin_expense_categories
       WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL AND COALESCE(is_active, true) = true
       LIMIT 1`,
      [categoryId, libraryId],
    )) as Array<{ id: string; name: string }>;
    return rows[0] ?? null;
  }

  /** [Scope: TENANT_DB] Lists active expense categories with persisted color ordered deterministically by name and id. */
  async listCategories(manager: EntityManager, libraryId: string): Promise<AdminAccountingExpenseCategoryDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, name, COALESCE(NULLIF(TRIM(color), ''), '#6366f1') AS color
       FROM public.admin_expense_categories
       WHERE library_id = $1::uuid AND deleted_at IS NULL AND COALESCE(is_active, true) = true
       ORDER BY name ASC, id ASC`,
      [libraryId],
    )) as ExpenseCategoryRow[];
    return rows.map(mapExpenseCategoryRow);
  }

  /** [Scope: TENANT_DB] Lists operating expenses with pagination, filters, escaped LIKE search, and tie-breaker ordering. */
  async listExpenses(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: ExpenseListFilters,
  ): Promise<ExpenseListResult> {
    const page = filters?.page && filters.page >= 1 ? filters.page : 1;
    const limit = filters?.limit && filters.limit >= 1 && filters.limit <= 100 ? filters.limit : 50;
    const offset = (page - 1) * limit;
    const searchPattern = filters?.search?.trim() ? `%${escapeLikePattern(filters.search.trim())}%` : null;
    const categoryName = filters?.categoryName?.trim() || null;
    const params: unknown[] = [
      libraryId, branchId ?? null, filters?.status ?? null, filters?.categoryId ?? null,
      filters?.startDate ?? null, filters?.endDate ?? null, categoryName, searchPattern,
    ];
    const whereClause = `WHERE e.library_id = $1::uuid
       AND ($2::uuid IS NULL OR e.branch_id = $2::uuid)
       AND ($3::text IS NULL OR e.status::text = $3::text)
       AND ($4::uuid IS NULL OR e.category_id = $4::uuid)
       AND ($5::date IS NULL OR e.expense_date >= $5::date)
       AND ($6::date IS NULL OR e.expense_date <= $6::date)
       AND ($7::text IS NULL OR LOWER(e.category_name) = LOWER($7::text))
       AND ($8::text IS NULL OR e.description ILIKE $8::text ESCAPE '\\' OR e.paid_by ILIKE $8::text ESCAPE '\\' OR e.category_name ILIKE $8::text ESCAPE '\\' OR e.vendor_name ILIKE $8::text ESCAPE '\\' OR e.voucher_no ILIKE $8::text ESCAPE '\\' OR COALESCE(e.notes, '') ILIKE $8::text ESCAPE '\\' OR COALESCE(e.requested_by, '') ILIKE $8::text ESCAPE '\\' OR ${resolveActorNameExpr('e.requested_by')} ILIKE $8::text ESCAPE '\\' OR b.name ILIKE $8::text ESCAPE '\\')
       AND e.deleted_at IS NULL`;

    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total ${FROM_JOIN} ${whereClause}`, params) as Promise<Array<{ total?: number }>>,
      manager.query(
        `SELECT ${EXPENSE_ALIASED_COLUMNS} ${FROM_JOIN} ${whereClause}
         ORDER BY e.expense_date DESC, e.created_at DESC, e.id DESC LIMIT $9 OFFSET $10`,
        [...params, limit, offset],
      ) as Promise<ExpenseRow[]>,
    ]);
    return { items: rows.map(mapExpenseRow), total: Number(countRows[0]?.total ?? 0) };
  }

  /** [Scope: TENANT_DB] Loads a single non-deleted expense record scoped by library and optional branch. */
  async getExpenseById(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    branchId?: string,
  ): Promise<AdminAccountingExpenseDomain | null> {
    const rows = (await manager.query(
      `SELECT ${EXPENSE_ALIASED_COLUMNS} ${FROM_JOIN}
       WHERE e.library_id = $1::uuid AND e.id = $2::uuid AND ($3::uuid IS NULL OR e.branch_id = $3::uuid) AND e.deleted_at IS NULL
       LIMIT 1`,
      [libraryId, expenseId, branchId ?? null],
    )) as ExpenseRow[];
    return rows[0] ? mapExpenseRow(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Locks and loads a single expense row inside an active DB transaction (Rule 41). */
  async getExpenseByIdForUpdate(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    branchId?: string,
  ): Promise<AdminAccountingExpenseDomain | null> {
    // Raw actor IDs preserved here so maker-checker self-approval check & audit snapshots compare exact UUIDs.
    const rows = (await manager.query(
      `SELECT ${EXPENSE_RAW_COLUMNS} ${FROM_JOIN}
       WHERE e.library_id = $1::uuid AND e.id = $2::uuid AND ($3::uuid IS NULL OR e.branch_id = $3::uuid) AND e.deleted_at IS NULL
       FOR UPDATE OF e`,
      [libraryId, expenseId, branchId ?? null],
    )) as ExpenseRow[];
    return rows[0] ? mapExpenseRow(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Aggregates BigInt expense KPIs in tenant_tz grouped by currency without status tab collapse. */
  getExpenseKpis(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: ExpenseKpiFilters,
  ): Promise<AdminAccountingExpensesKpisDomain> {
    return queryExpenseKpis(manager, libraryId, branchId, filters);
  }
}
