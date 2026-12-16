// RESPONSIBILITY: Repository for TENANT_DB admin_expenses & admin_expense_categories (Rule 7).
// FLOW: AdminAccountingExpensesService -> AdminAccountingExpensesRepository -> PostgreSQL (branches, admin_expense_categories, admin_expenses)

import { randomInt, randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

interface ExpenseRow {
  id: string; library_id: string; branch_id: string; branch_name?: string | null; expense_date: string; category_id: string | null;
  category_name: string; description: string; amount_minor: string; currency: string; paid_by: string;
  mode: string; vendor_name: string | null; voucher_no: string | null; receipt_url: string | null;
  is_petty_cash_request: boolean; requested_by: string | null; status: string; rejection_reason: string | null;
  approved_by: string | null; approved_at: Date | string | null; notes: string | null; created_at: Date | string;
}

const EXPENSE_RETURNING_COLUMNS = `id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  COALESCE((SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.library_id = library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name,
  expense_date::text AS expense_date, category_id::text AS category_id, category_name, description, amount_minor::text AS amount_minor,
  currency, paid_by, mode, vendor_name, voucher_no, receipt_url, is_petty_cash_request,
  requested_by, status, rejection_reason, approved_by, approved_at, notes, created_at`;

const EXPENSE_ALIASED_COLUMNS = `e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id,
  COALESCE(b.name, '') AS branch_name, e.expense_date::text AS expense_date,
  e.category_id::text AS category_id, e.category_name, e.description, e.amount_minor::text AS amount_minor,
  e.currency, e.paid_by, e.mode, e.vendor_name, e.voucher_no, e.receipt_url, e.is_petty_cash_request,
  e.requested_by, e.status, e.rejection_reason, e.approved_by, e.approved_at, e.notes, e.created_at`;

@Injectable()
export class AdminAccountingExpensesRepository {
  private mapExpenseRow(r: ExpenseRow): AdminAccountingExpenseDomain {
    return {
      id: r.id,
      libraryId: r.library_id,
      branchId: r.branch_id,
      branchName: r.branch_name ?? '',
      expenseDate: r.expense_date,
      categoryId: r.category_id,
      categoryName: r.category_name,
      description: r.description,
      amountMinor: String(r.amount_minor),
      currency: r.currency,
      paidBy: r.paid_by,
      mode: r.mode,
      vendorName: r.vendor_name,
      voucherNo: r.voucher_no,
      receiptUrl: r.receipt_url,
      isPettyCashRequest: Boolean(r.is_petty_cash_request),
      requestedBy: r.requested_by,
      status: r.status,
      rejectionReason: r.rejection_reason,
      approvedBy: r.approved_by,
      approvedAt: r.approved_at ? (r.approved_at instanceof Date ? r.approved_at.toISOString() : String(r.approved_at)) : null,
      notes: r.notes,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
  }

  /**
   * [Scope: TENANT_DB] Verifies branch ownership for tenant.
   */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as unknown[];
    return rows.length > 0;
  }

  /**
   * [Scope: TENANT_DB] Resolves an active expense category owned by the tenant.
   */
  async findActiveCategoryById(
    manager: EntityManager,
    libraryId: string,
    categoryId: string,
  ): Promise<{ id: string; name: string } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name
       FROM public.admin_expense_categories
       WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL AND is_active = true
       LIMIT 1`,
      [categoryId, libraryId],
    )) as Array<{ id: string; name: string }>;
    return rows[0] ?? null;
  }

  /**
   * [Scope: TENANT_DB] Lists expense categories for tenant.
   */
  async listCategories(manager: EntityManager, libraryId: string): Promise<AdminAccountingExpenseCategoryDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, name, '#6366f1'::text AS color
       FROM public.admin_expense_categories
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       ORDER BY name ASC`,
      [libraryId],
    )) as Array<{ id: string; library_id: string; name: string; color: string }>;
    return rows.map((r) => ({ id: r.id, libraryId: r.library_id, name: r.name, color: r.color }));
  }

  /**
   * [Scope: TENANT_DB] Lists operating expenses for tenant/branch with pagination and filters.
   */
  async listExpenses(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: {
      page?: number;
      limit?: number;
      status?: string;
      categoryId?: string;
      categoryName?: string;
      startDate?: string;
      endDate?: string;
      search?: string;
    },
  ): Promise<{ items: AdminAccountingExpenseDomain[]; total: number }> {
    const page = filters?.page && filters.page >= 1 ? filters.page : 1;
    const limit = filters?.limit && filters.limit >= 1 && filters.limit <= 100 ? filters.limit : 50;
    const offset = (page - 1) * limit;
    const searchPattern = filters?.search?.trim() ? `%${filters.search.trim()}%` : null;
    const categoryName = filters?.categoryName?.trim() || null;
    const params: unknown[] = [
      libraryId,
      branchId ?? null,
      filters?.status ?? null,
      filters?.categoryId ?? null,
      filters?.startDate ?? null,
      filters?.endDate ?? null,
      categoryName,
      searchPattern,
    ];
    const fromClause = `FROM public.admin_expenses e
       LEFT JOIN public.branches b
         ON b.id = e.branch_id
        AND b.library_id = e.library_id
        AND b.deleted_at IS NULL`;
    const whereClause = `WHERE e.library_id = $1::uuid
       AND ($2::uuid IS NULL OR e.branch_id = $2::uuid)
       AND ($3::text IS NULL OR e.status::text = $3::text)
       AND ($4::uuid IS NULL OR e.category_id = $4::uuid)
       AND ($5::date IS NULL OR e.expense_date >= $5::date)
       AND ($6::date IS NULL OR e.expense_date <= $6::date)
       AND ($7::text IS NULL OR LOWER(e.category_name) = LOWER($7::text))
       AND (
         $8::text IS NULL
         OR e.description ILIKE $8::text
         OR e.paid_by ILIKE $8::text
         OR e.category_name ILIKE $8::text
         OR e.vendor_name ILIKE $8::text
         OR e.voucher_no ILIKE $8::text
         OR b.name ILIKE $8::text
       )
       AND e.deleted_at IS NULL`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${fromClause} ${whereClause}`,
      params,
    )) as Array<{ total?: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT ${EXPENSE_ALIASED_COLUMNS}
       ${fromClause}
       ${whereClause}
       ORDER BY e.expense_date DESC, e.created_at DESC LIMIT $9 OFFSET $10`,
      [...params, limit, offset],
    )) as ExpenseRow[];

    return { items: rows.map((r) => this.mapExpenseRow(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Loads single expense by ID for tenant/branch.
   */
  async getExpenseById(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    branchId?: string,
  ): Promise<AdminAccountingExpenseDomain | null> {
    const rows = (await manager.query(
      `SELECT ${EXPENSE_ALIASED_COLUMNS}
       FROM public.admin_expenses e
       LEFT JOIN public.branches b
         ON b.id = e.branch_id
        AND b.library_id = e.library_id
        AND b.deleted_at IS NULL
       WHERE e.library_id = $1::uuid AND e.id = $2::uuid AND ($3::uuid IS NULL OR e.branch_id = $3::uuid) AND e.deleted_at IS NULL
       LIMIT 1`,
      [libraryId, expenseId, branchId ?? null],
    )) as ExpenseRow[];
    return rows[0] ? this.mapExpenseRow(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Records an operating expense.
   */
  async createExpense(
    manager: EntityManager,
    input: {
      libraryId: string; branchId: string; expenseDate: string; categoryId: string | null;
      categoryName: string; description: string; amountMinor: number; currency: string;
      paidBy: string; mode: string; vendorName: string | null; receiptUrl: string | null;
      isPettyCashRequest: boolean; requestedBy: string | null; notes: string | null;
    },
  ): Promise<AdminAccountingExpenseDomain> {
    const voucherNo = `EXP-${randomInt(10000, 99999)}`;
    const status = input.isPettyCashRequest || input.amountMinor > 200000 ? 'PENDING_APPROVAL' : 'APPROVED';
    const rows = (await manager.query(
      `INSERT INTO public.admin_expenses
        (id, library_id, branch_id, expense_date, category_id, category_name, description, amount_minor, currency,
         paid_by, mode, vendor_name, voucher_no, receipt_url, is_petty_cash_request, requested_by, status, notes, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5::uuid, $6, $7, $8::bigint, $9,
               $10, $11, $12, $13, $14, $15, $16, $17, $18, 0)
       RETURNING ${EXPENSE_RETURNING_COLUMNS}`,
      [
        randomUUID(), input.libraryId, input.branchId, input.expenseDate, input.categoryId, input.categoryName,
        input.description, String(input.amountMinor), input.currency, input.paidBy, input.mode,
        input.vendorName, voucherNo, input.receiptUrl, input.isPettyCashRequest, input.requestedBy, status, input.notes,
      ],
    )) as ExpenseRow[];
    if (!rows[0]) throw new InternalServerErrorException('EXPENSE_INSERT_EMPTY_RESULT');
    return this.mapExpenseRow(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Approves or rejects a pending expense request.
   */
  async approveOrReject(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    status: 'APPROVED' | 'REJECTED',
    approvedBy: string,
    rejectionReason: string | null,
    branchId?: string,
  ): Promise<AdminAccountingExpenseDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_expenses
       SET status = $3,
           approved_by = $4,
           approved_at = clock_timestamp(),
           rejection_reason = COALESCE($5, rejection_reason),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid
         AND id = $2::uuid
         AND ($6::uuid IS NULL OR branch_id = $6::uuid)
         AND status = 'PENDING_APPROVAL'
         AND deleted_at IS NULL
       RETURNING ${EXPENSE_RETURNING_COLUMNS}`,
      [libraryId, expenseId, status, approvedBy, rejectionReason, branchId ?? null],
    )) as ExpenseRow[];
    return rows[0] ? this.mapExpenseRow(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes an expense record within tenant/branch scope.
   */
  async softDeleteExpense(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    branchId?: string,
  ): Promise<{ id: string } | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_expenses
       SET deleted_at = CURRENT_TIMESTAMP,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid
         AND id = $2::uuid
         AND ($3::uuid IS NULL OR branch_id = $3::uuid)
         AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, expenseId, branchId ?? null],
    )) as Array<{ id: string }>;
    return rows[0] ?? null;
  }
}
