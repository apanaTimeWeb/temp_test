// RESPONSIBILITY: Parameterized SQL repository for manager branch expenses (admin_expenses).
// FLOW: ManagerAccountingExpensesService -> ManagerAccountingExpensesRepository -> PostgreSQL (admin_expenses)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerAccountingExpensesNotFoundException } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-exceptions/manager-accounting-expenses.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type {
  CreateManagerExpenseDto,
  ManagerExpensesQueryDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';

/**
 * [Scope: TENANT_DB] manager-accounting-expenses.repository implementation.
 */
@Injectable()
export class ManagerAccountingExpensesRepository {
  async listExpenses(
    manager: EntityManager,
    libraryId: string,
    query: ManagerExpensesQueryDto,
  ): Promise<ManagerAccountingExpenseDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND status = $${params.length}`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", expense_date::text AS "expenseDate",
        category_id AS "categoryId", category_name AS "categoryName",
        description, amount_minor::double precision AS "amountMinor", currency,
        paid_by AS "paidBy", mode, vendor_name AS "vendorName",
        voucher_no AS "voucherNo", receipt_url AS "receiptUrl",
        is_petty_cash_request AS "isPettyCashRequest",
        requested_by AS "requestedBy", status, notes
       FROM public.admin_expenses
      WHERE ${where}
      ORDER BY expense_date DESC, created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerAccountingExpenseDomain[];

    return rows;
  }

  async createExpense(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerExpenseDto,
  ): Promise<ManagerAccountingExpenseDomain> {
    const id = randomUUID();
    const expenseDate = dto.expenseDate ? dto.expenseDate.slice(0, 10) : new Date().toISOString().slice(0, 10);

    await manager.query(
      `INSERT INTO public.admin_expenses (
        id, library_id, branch_id, expense_date, category_id, category_name,
        description, amount_minor, currency, paid_by, mode, vendor_name,
        voucher_no, receipt_url, is_petty_cash_request, requested_by, status, notes
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::date, $5::uuid, $6,
        $7, $8::bigint, 'INR', $9, $10, $11,
        $12, $13, $14, $15, 'PENDING_APPROVAL', $16
      )`,
      [
        id,
        libraryId,
        dto.branchId,
        expenseDate,
        dto.categoryId ?? null,
        dto.categoryName.trim(),
        dto.description.trim(),
        dto.amountMinor,
        dto.paidBy?.trim() ?? 'Manager',
        dto.mode.trim(),
        dto.vendorName?.trim() ?? null,
        dto.voucherNo?.trim() ?? `VCH-${Date.now()}`,
        dto.receiptUrl?.trim() ?? null,
        dto.isPettyCashRequest ?? false,
        'Manager',
        dto.notes?.trim() ?? null,
      ],
    );

    const createdRows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", expense_date::text AS "expenseDate",
        category_id AS "categoryId", category_name AS "categoryName",
        description, amount_minor::double precision AS "amountMinor", currency,
        paid_by AS "paidBy", mode, vendor_name AS "vendorName",
        voucher_no AS "voucherNo", receipt_url AS "receiptUrl",
        is_petty_cash_request AS "isPettyCashRequest",
        requested_by AS "requestedBy", status, notes
       FROM public.admin_expenses
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerAccountingExpenseDomain[];
    const created = createdRows[0];
    if (!created) throw new ManagerAccountingExpensesNotFoundException('Created expense not found');
    return created;
  }

  async softDeleteExpense(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<{ id: string; deleted: boolean }> {
    const updatedRaw = await manager.query(
      `UPDATE public.admin_expenses SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ id: string }>;

    if (!updated[0]) throw new ManagerAccountingExpensesNotFoundException('Expense record not found');
    return { id, deleted: true };
  }

  async getBranchContext(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ branchId: string | null }> {
    const settingsRows = (await manager.query(
      `SELECT branch_id AS "branchId"
         FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    if (settingsRows[0]?.branchId) {
      return { branchId: settingsRows[0].branchId };
    }
    const branchRows = (await manager.query(
      `SELECT id AS "branchId"
         FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    return { branchId: branchRows[0]?.branchId ?? null };
  }
}
