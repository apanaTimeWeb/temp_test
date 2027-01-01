// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager branch expenses (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerAccountingExpensesService -> ManagerAccountingExpensesReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  MANAGER_EXPENSES_DEFAULT_TIMEZONE,
  MANAGER_EXPENSE_STATUS_ALIAS_MAP,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import { ManagerAccountingExpensesMapper } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type {
  ManagerExpenseRow,
  ManagerExpensesListFilters,
  ManagerExpensesListResult,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-types/manager-accounting-expenses.types.js';

export const EXPENSE_SELECT_COLS = `
  id::text AS id, branch_id::text AS "branchId", expense_date::text AS "expenseDate",
  category_id::text AS "categoryId", category_name AS "categoryName", description,
  amount_minor::text AS "amountMinor", currency, paid_by AS "paidBy", mode::text AS mode,
  vendor_name AS "vendorName", voucher_no AS "voucherNo", receipt_url AS "receiptUrl",
  is_petty_cash_request AS "isPettyCashRequest", requested_by AS "requestedBy",
  status::text AS status, notes`;

/**
 * [Scope: TENANT_DB] Read-only queries for admin_expenses, admin_expense_categories, admin_branch_settings, branches, and libraries timezone.
 */
@Injectable()
export class ManagerAccountingExpensesReadRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok?: number }>;
    return rows.length > 0;
  }

  async findActiveCategoryById(manager: EntityManager, libraryId: string, categoryId: string): Promise<{ id: string; name: string } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name FROM public.admin_expense_categories
        WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL AND COALESCE(is_active, true) = true LIMIT 1`,
      [categoryId, libraryId],
    )) as Array<{ id: string; name: string }>;
    return rows[0] ?? null;
  }

  async findActiveCategoryByName(manager: EntityManager, libraryId: string, categoryName: string): Promise<{ id: string; name: string } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name FROM public.admin_expense_categories
        WHERE library_id = $1::uuid AND LOWER(BTRIM(name)) = LOWER(BTRIM($2)) AND deleted_at IS NULL AND COALESCE(is_active, true) = true LIMIT 1`,
      [libraryId, categoryName],
    )) as Array<{ id: string; name: string }>;
    return rows[0] ?? null;
  }

  async listActiveCategories(manager: EntityManager, libraryId: string): Promise<Array<{ id: string; name: string; budgetMinor?: string; currency?: string }>> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name, COALESCE(budget_minor, 0)::bigint::text AS "budgetMinor", COALESCE(NULLIF(BTRIM(currency), ''), 'INR') AS currency
         FROM public.admin_expense_categories
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND COALESCE(is_active, true) = true
        ORDER BY name ASC, id ASC LIMIT 200`,
      [libraryId],
    )) as Array<{ id: string; name: string; budgetMinor?: string; currency?: string }>;
    return rows.map((r) => ({ id: r.id, name: r.name, budgetMinor: r.budgetMinor ?? '0', currency: r.currency ?? 'INR' }));
  }

  async existsByVoucherNo(manager: EntityManager, libraryId: string, voucherNo: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.admin_expenses
        WHERE library_id = $1::uuid AND LOWER(BTRIM(voucher_no)) = LOWER(BTRIM($2)) AND deleted_at IS NULL LIMIT 1`,
      [libraryId, voucherNo],
    )) as Array<{ ok?: number }>;
    return rows.length > 0;
  }

  async hasApprovedSettlementForDate(manager: EntityManager, libraryId: string, branchId: string, expenseDate: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, expenseDate],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  async categoryBelongsToLibrary(manager: EntityManager, libraryId: string, categoryId: string): Promise<boolean> {
    return (await this.findActiveCategoryById(manager, libraryId, categoryId)) !== null;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [libraryId, MANAGER_EXPENSES_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string }>;
    return rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_EXPENSES_DEFAULT_TIMEZONE }).format(new Date());
  }

  async listExpenses(manager: EntityManager, libraryId: string, query: ManagerExpensesListFilters): Promise<ManagerExpensesListResult> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (query.status) {
      params.push([...MANAGER_EXPENSE_STATUS_ALIAS_MAP[query.status]]);
      where += ` AND status::text = ANY($${params.length}::text[])`;
    }
    if (query.mode) {
      params.push(query.mode.trim().toUpperCase());
      where += ` AND UPPER(mode::text) = $${params.length}`;
    }
    if (query.category?.trim()) {
      params.push(query.category.trim());
      where += ` AND LOWER(category_name) = LOWER($${params.length})`;
    }
    if (query.dateFrom?.trim()) {
      params.push(query.dateFrom.trim().slice(0, 10));
      where += ` AND expense_date >= $${params.length}::date`;
    }
    if (query.dateTo?.trim()) {
      params.push(query.dateTo.trim().slice(0, 10));
      where += ` AND expense_date <= $${params.length}::date`;
    }
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[\\%_]/g, (m) => `\\${m}`);
      params.push(`%${escaped}%`);
      const p = `$${params.length}`;
      where += ` AND (description ILIKE ${p} ESCAPE '\\' OR category_name ILIKE ${p} ESCAPE '\\' OR COALESCE(vendor_name, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(voucher_no, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(paid_by, '') ILIKE ${p} ESCAPE '\\')`;
    }
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const offset = (page - 1) * limit;
    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_expenses WHERE ${where}`, params) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT ${EXPENSE_SELECT_COLS} FROM public.admin_expenses WHERE ${where}
          ORDER BY expense_date DESC, created_at DESC, id DESC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerExpenseRow[]>,
    ]);
    return { items: rows.map((row) => ManagerAccountingExpensesMapper.toDomain(row)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  async findById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<ManagerAccountingExpenseDomain | undefined> {
    const rows = (await manager.query(
      `SELECT ${EXPENSE_SELECT_COLS} FROM public.admin_expenses
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL LIMIT 1`,
      [libraryId, id, branchId ?? null],
    )) as ManagerExpenseRow[];
    return rows[0] ? ManagerAccountingExpensesMapper.toDomain(rows[0]) : undefined;
  }

  async getBranchContext(manager: EntityManager, libraryId: string, actorBranchId?: string): Promise<{ branchId: string | null }> {
    if (actorBranchId) return { branchId: actorBranchId };
    const settingsRows = (await manager.query(
      `SELECT branch_id::text AS "branchId" FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    if (settingsRows[0]?.branchId) return { branchId: settingsRows[0].branchId };
    const branchRows = (await manager.query(
      `SELECT id::text AS "branchId" FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    return { branchId: branchRows[0]?.branchId ?? null };
  }
}
