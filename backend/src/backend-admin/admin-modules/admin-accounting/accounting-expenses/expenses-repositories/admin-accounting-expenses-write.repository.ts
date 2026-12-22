// RESPONSIBILITY: Concern-split write repository for TENANT_DB admin_expenses, audit_logs, and outbox_events (Rule 7, Rule 8A.1, Rule 30, Rule 41).
// FLOW: AdminAccountingExpensesService -> AdminAccountingExpensesWriteRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { AdminAccountingExpensesTransactionFailedException } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_MINOR,
  ADMIN_ACCOUNTING_EXPENSES_OUTBOX_SCHEMA_VERSION,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import { mapExpenseRow } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-row.mapper.js';
import { AdminExpenseApprovalStatus } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-expense.entity.js';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingExpenseDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import type {
  CreateExpenseInput,
  ExpenseAuditLogInput,
  ExpenseOutboxEventInput,
  ExpenseRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-types/admin-accounting-expenses.types.js';

const EXPENSE_RETURNING_COLUMNS = `id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  COALESCE((
    SELECT b.name
    FROM public.branches b
    WHERE b.id = public.admin_expenses.branch_id
      AND b.library_id = public.admin_expenses.library_id
      AND b.deleted_at IS NULL
    LIMIT 1
  ), '') AS branch_name,
  expense_date::text AS expense_date, category_id::text AS category_id, category_name, description, amount_minor::text AS amount_minor,
  currency, paid_by, mode, vendor_name, voucher_no, receipt_url, is_petty_cash_request,
  requested_by, status, rejection_reason, approved_by, approved_at, notes, created_at`;

@Injectable()
export class AdminAccountingExpensesWriteRepository {
  /** [Scope: TENANT_DB] Records an operating expense with collision-resistant voucher number and approval threshold. */
  async createExpense(manager: EntityManager, input: CreateExpenseInput): Promise<AdminAccountingExpenseDomain> {
    const compactDate = input.expenseDate.replaceAll('-', '').slice(0, 8);
    const voucherNo = `EXP-${compactDate}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const status =
      input.isPettyCashRequest || input.amountMinor > ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_MINOR
        ? AdminExpenseApprovalStatus.PENDING_APPROVAL
        : AdminExpenseApprovalStatus.APPROVED;
    const rows = extractReturningRows<ExpenseRow>(
      await manager.query(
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
      ),
    );
    if (!rows[0]) throw new AdminAccountingExpensesTransactionFailedException();
    return mapExpenseRow(rows[0]);
  }

  /** [Scope: TENANT_DB] Approves or rejects a pending expense record inside tenant/branch scope. */
  async approveOrReject(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    status: 'APPROVED' | 'REJECTED',
    approvedBy: string,
    rejectionReason: string | null,
    branchId?: string,
  ): Promise<AdminAccountingExpenseDomain | null> {
    const rows = extractReturningRows<ExpenseRow>(
      await manager.query(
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
      ),
    );
    return rows[0] ? mapExpenseRow(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Soft-deletes an expense record within tenant/branch scope. */
  async softDeleteExpense(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    branchId?: string,
  ): Promise<{ id: string } | null> {
    const rows = extractReturningRows<{ id: string }>(
      await manager.query(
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
      ),
    );
    return rows[0] ?? null;
  }

  /** [Scope: TENANT_DB] Inserts a redacted immutable audit log row inside the active DB transaction (Rule 30). */
  async insertAuditLog(manager: EntityManager, input: ExpenseAuditLogInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id,
         request_id, library_id, old_value, new_value, detail)
       VALUES ($1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'admin_expenses', $5::text,
               $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10)`,
      [
        randomUUID(), input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId,
        input.libraryId, input.oldValue ? JSON.stringify(input.oldValue) : null,
        input.newValue ? JSON.stringify(input.newValue) : null, input.detail,
      ],
    );
  }

  /** [Scope: TENANT_DB] Inserts a durable versioned outbox event atomically with the expense mutation (Rule 8A.1). */
  async insertOutboxEvent(manager: EntityManager, input: ExpenseOutboxEventInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, clock_timestamp(), 0, 'PENDING')`,
      [
        randomUUID(),
        input.eventId,
        input.eventType,
        input.aggregateId,
        JSON.stringify(input.payload),
        ADMIN_ACCOUNTING_EXPENSES_OUTBOX_SCHEMA_VERSION,
      ],
    );
  }
}
