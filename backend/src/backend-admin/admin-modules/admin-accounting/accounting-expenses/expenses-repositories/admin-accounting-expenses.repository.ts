// RESPONSIBILITY: Repository for TENANT_DB admin_expenses & admin_expense_categories (Rule 7).
// FLOW: AdminAccountingExpensesService -> AdminAccountingExpensesRepository -> PostgreSQL (branches, admin_expense_categories, admin_expenses)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { randomInt, randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

@Injectable()
export class AdminAccountingExpensesRepository {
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
      `SELECT id::text AS id, library_id::text AS library_id, name, color
       FROM public.admin_expense_categories
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       ORDER BY name ASC`,
      [libraryId],
    )) as Array<{ id: string; library_id: string; name: string; color: string }>;
    return rows.map((r) => ({ id: r.id, libraryId: r.library_id, name: r.name, color: r.color }));
  }

  /**
   * [Scope: TENANT_DB] Lists operating expenses for tenant/branch.
   */
  async listExpenses(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminAccountingExpenseDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, expense_date::text AS expense_date,
              category_id::text AS category_id, category_name, description, amount_minor::text AS amount_minor,
              currency, paid_by, mode, vendor_name, voucher_no, receipt_url, is_petty_cash_request,
              requested_by, status, rejection_reason, approved_by, approved_at, notes, created_at
       FROM public.admin_expenses
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY expense_date DESC, created_at DESC LIMIT 300`,
      [libraryId, branchId ?? null],
    )) as Array<{
      id: string; library_id: string; branch_id: string; expense_date: string; category_id: string | null;
      category_name: string; description: string; amount_minor: string; currency: string; paid_by: string;
      mode: string; vendor_name: string | null; voucher_no: string | null; receipt_url: string | null;
      is_petty_cash_request: boolean; requested_by: string | null; status: string; rejection_reason: string | null;
      approved_by: string | null; approved_at: Date | string | null; notes: string | null; created_at: Date | string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      libraryId: r.library_id,
      branchId: r.branch_id,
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
    }));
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
    const status = input.isPettyCashRequest ? 'PENDING_APPROVAL' : 'APPROVED';
    const rows = (await manager.query(
      `INSERT INTO public.admin_expenses
        (id, library_id, branch_id, expense_date, category_id, category_name, description, amount_minor, currency,
         paid_by, mode, vendor_name, voucher_no, receipt_url, is_petty_cash_request, requested_by, status, notes, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5::uuid, $6, $7, $8::bigint, $9,
               $10, $11, $12, $13, $14, $15, $16, $17, $18, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, expense_date::text AS expense_date,
                 category_id::text AS category_id, category_name, description, amount_minor::text AS amount_minor,
                 currency, paid_by, mode, vendor_name, voucher_no, receipt_url, is_petty_cash_request,
                 requested_by, status, rejection_reason, approved_by, approved_at, notes, created_at`,
      [
        randomUUID(), input.libraryId, input.branchId, input.expenseDate, input.categoryId, input.categoryName,
        input.description, String(input.amountMinor), input.currency, input.paidBy, input.mode,
        input.vendorName, voucherNo, input.receiptUrl, input.isPettyCashRequest, input.requestedBy, status, input.notes,
      ],
    )) as Array<{
      id: string; library_id: string; branch_id: string; expense_date: string; category_id: string | null;
      category_name: string; description: string; amount_minor: string; currency: string; paid_by: string;
      mode: string; vendor_name: string | null; voucher_no: string | null; receipt_url: string | null;
      is_petty_cash_request: boolean; requested_by: string | null; status: string; rejection_reason: string | null;
      approved_by: string | null; approved_at: Date | string | null; notes: string | null; created_at: Date | string;
    }>;
    if (!rows[0]) throw new InternalServerErrorException('EXPENSE_INSERT_EMPTY_RESULT');
    const r = rows[0];
    return {
      id: r.id, libraryId: r.library_id, branchId: r.branch_id, expenseDate: r.expense_date, categoryId: r.category_id,
      categoryName: r.category_name, description: r.description, amountMinor: String(r.amount_minor), currency: r.currency,
      paidBy: r.paid_by, mode: r.mode, vendorName: r.vendor_name, voucherNo: r.voucher_no, receiptUrl: r.receipt_url,
      isPettyCashRequest: Boolean(r.is_petty_cash_request), requestedBy: r.requested_by, status: r.status,
      rejectionReason: r.rejection_reason, approvedBy: r.approved_by,
      approvedAt: r.approved_at ? (r.approved_at instanceof Date ? r.approved_at.toISOString() : String(r.approved_at)) : null,
      notes: r.notes, createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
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
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($6::uuid IS NULL OR branch_id = $6::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, expense_date::text AS expense_date,
                 category_id::text AS category_id, category_name, description, amount_minor::text AS amount_minor,
                 currency, paid_by, mode, vendor_name, voucher_no, receipt_url, is_petty_cash_request,
                 requested_by, status, rejection_reason, approved_by, approved_at, notes, created_at`,
      [libraryId, expenseId, status, approvedBy, rejectionReason, branchId ?? null],
    )) as Array<{
      id: string; library_id: string; branch_id: string; expense_date: string; category_id: string | null;
      category_name: string; description: string; amount_minor: string; currency: string; paid_by: string;
      mode: string; vendor_name: string | null; voucher_no: string | null; receipt_url: string | null;
      is_petty_cash_request: boolean; requested_by: string | null; status: string; rejection_reason: string | null;
      approved_by: string | null; approved_at: Date | string | null; notes: string | null; created_at: Date | string;
    }>;
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: r.id, libraryId: r.library_id, branchId: r.branch_id, expenseDate: r.expense_date, categoryId: r.category_id,
      categoryName: r.category_name, description: r.description, amountMinor: String(r.amount_minor), currency: r.currency,
      paidBy: r.paid_by, mode: r.mode, vendorName: r.vendor_name, voucherNo: r.voucher_no, receiptUrl: r.receipt_url,
      isPettyCashRequest: Boolean(r.is_petty_cash_request), requestedBy: r.requested_by, status: r.status,
      rejectionReason: r.rejection_reason, approvedBy: r.approved_by,
      approvedAt: r.approved_at ? (r.approved_at instanceof Date ? r.approved_at.toISOString() : String(r.approved_at)) : null,
      notes: r.notes, createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
  }
}
