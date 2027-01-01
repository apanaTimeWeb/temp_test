// RESPONSIBILITY: Concern-split parameterized SQL write repository for manager branch expenses (admin_expenses).
// FLOW: ManagerAccountingExpensesService -> ManagerAccountingExpensesRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_EXPENSES_DEFAULT_CURRENCY,
  ManagerExpenseApprovalStatus,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import {
  ManagerAccountingExpensesConflictException,
  ManagerAccountingExpensesForbiddenException,
  ManagerAccountingExpensesNotFoundException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-exceptions/manager-accounting-expenses.exceptions.js';
import {
  ManagerAccountingExpensesMapper,
  parseSafeMinorInt,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses.mapper.js';
import { EXPENSE_SELECT_COLS } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type { CreateManagerExpenseDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';
import type {
  ManagerExpenseRow,
  ManagerExpenseSoftDeleteOutcome,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-types/manager-accounting-expenses.types.js';

function extractReturning<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return (Array.isArray(raw[0]) ? raw[0] : raw) as T[];
}

/**
 * [Scope: TENANT_DB] Transactional write repository for admin_expenses (owner: admin-accounting).
 */
@Injectable()
export class ManagerAccountingExpensesRepository {
  /**
   * Inserts a new PENDING_APPROVAL branch expense with explicit PG enum casts and collision-resistant voucher number.
   */
  async createExpense(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    expenseDate: string,
    requestedBy: string,
    dto: CreateManagerExpenseDto,
    authoritativeCategoryName?: string,
    authoritativeCategoryId?: string | null,
  ): Promise<ManagerAccountingExpenseDomain> {
    const id = randomUUID();
    const compactDate = expenseDate.replaceAll('-', '').slice(0, 8);
    const voucherNo = dto.voucherNo?.trim() || `EXP-${compactDate}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const resolvedCategoryId = authoritativeCategoryId ?? dto.categoryId ?? null;
    // FIN-10: Resolve authoritative library/tenant currency instead of hardcoding INR.
    const currencyRows = (await manager.query(
      `SELECT COALESCE(
         (SELECT NULLIF(BTRIM(c.currency), '') FROM public.admin_expense_categories c WHERE c.library_id = $1::uuid AND c.id = $2::uuid AND c.deleted_at IS NULL LIMIT 1),
         (SELECT p.currency FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.branch_id = $3::uuid AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED') GROUP BY p.currency ORDER BY COUNT(*) DESC, p.currency ASC LIMIT 1),
         (SELECT p2.currency FROM public.admin_payments p2 WHERE p2.library_id = $1::uuid AND p2.deleted_at IS NULL AND p2.status::text IN ('PAID', 'COMPLETED') GROUP BY p2.currency ORDER BY COUNT(*) DESC, p2.currency ASC LIMIT 1),
         $4::text
       ) AS currency`,
      [libraryId, resolvedCategoryId, branchId, MANAGER_EXPENSES_DEFAULT_CURRENCY],
    )) as Array<{ currency?: string | null }>;
    const resolvedCurrency = (currencyRows?.[0]?.currency ?? MANAGER_EXPENSES_DEFAULT_CURRENCY).trim().toUpperCase() || MANAGER_EXPENSES_DEFAULT_CURRENCY;

    const resolvedPaidBy = dto.paidBy?.trim() || (await resolveExpenseActorDisplayName(manager, libraryId, requestedBy));
    const rows = extractReturning<ManagerExpenseRow>(
      await manager.query(
        `INSERT INTO public.admin_expenses (
          id, library_id, branch_id, expense_date, category_id, category_name,
          description, amount_minor, currency, paid_by, mode, vendor_name,
          voucher_no, receipt_url, is_petty_cash_request, requested_by, status, notes, revision
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::date, $5::uuid, $6,
          $7, $8::bigint, $9, $10, $11::public.admin_expenses_mode_enum, $12,
          $13, $14, $15, $16, $17::public.admin_expenses_status_enum, $18, 0
        ) RETURNING ${EXPENSE_SELECT_COLS}`,
        [
          id,
          libraryId,
          branchId,
          expenseDate,
          resolvedCategoryId,
          (authoritativeCategoryName ?? dto.categoryName).trim(),
          dto.description.trim(),
          String(dto.amountMinor),
          resolvedCurrency,
          resolvedPaidBy,
          dto.mode,
          dto.vendorName?.trim() || null,
          voucherNo,
          dto.receiptUrl?.trim() || null,
          Boolean(dto.isPettyCashRequest),
          requestedBy.slice(0, 120),
          ManagerExpenseApprovalStatus.PENDING_APPROVAL,
          dto.notes?.trim() || null,
        ],
      ),
    );
    if (!rows[0]) throw new ManagerAccountingExpensesNotFoundException('Created expense could not be returned.');
    return ManagerAccountingExpensesMapper.toDomain(rows[0]);
  }

  /**
   * Soft-deletes a PENDING_APPROVAL expense under FOR UPDATE lock; blocks deleting APPROVED/ledger-posted expenses with 409
   * and blocks managers from deleting Admin-owned or another user's expense with 403 (MGR-26.3, U31-B01/B03/B04).
   */
  async softDeleteExpense(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
    actor?: { actorId: string; isAdmin: boolean },
  ): Promise<ManagerExpenseSoftDeleteOutcome> {
    const locked = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", status::text AS status,
              amount_minor::text AS "amountMinor", requested_by AS "requestedBy"
         FROM public.admin_expenses
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; branchId: string; status: string; amountMinor: string; requestedBy?: string | null }>;
    const existing = locked[0];
    if (!existing) {
      throw new ManagerAccountingExpensesNotFoundException('Expense record not found.');
    }
    if (existing.status !== ManagerExpenseApprovalStatus.PENDING_APPROVAL) {
      throw new ManagerAccountingExpensesConflictException(
        `Cannot delete expense in ${existing.status} status; only PENDING_APPROVAL expenses may be deleted.`,
      );
    }
    if (actor && !actor.isAdmin) {
      const ownerId = existing.requestedBy?.trim().toLowerCase() ?? '';
      if (!ownerId || ownerId !== actor.actorId.trim().toLowerCase()) {
        throw new ManagerAccountingExpensesForbiddenException(
          'Only the creator or an admin may delete this pending expense.',
        );
      }
    }

    const rows = extractReturning<{ id: string; branchId: string; status: string; amountMinor: string }>(
      await manager.query(
        `UPDATE public.admin_expenses
            SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND ($3::uuid IS NULL OR branch_id = $3::uuid)
            AND status::text = 'PENDING_APPROVAL'
            AND deleted_at IS NULL
          RETURNING id::text AS id, branch_id::text AS "branchId", status::text AS status, amount_minor::text AS "amountMinor"`,
        [libraryId, id, branchId ?? null],
      ),
    );
    if (!rows[0]) {
      throw new ManagerAccountingExpensesConflictException('Expense status changed before deletion.');
    }
    return {
      id: rows[0].id,
      branchId: rows[0].branchId,
      previousStatus: rows[0].status,
      amountMinor: parseSafeMinorInt(rows[0].amountMinor, 'amountMinor'),
    };
  }
}

async function resolveExpenseActorDisplayName(manager: EntityManager, libraryId: string, rawActor: string | null | undefined): Promise<string> {
  const raw = rawActor?.trim() ?? '';
  if (!raw) return 'Manager';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) return raw.slice(0, 120);
  const staff = (await manager.query(
    `SELECT NULLIF(BTRIM(name), '') AS name FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL AND (id = $2::uuid OR master_user_id = $2::uuid) LIMIT 1`,
    [libraryId, raw],
  )) as Array<{ name?: string | null }>;
  if (staff[0]?.name) return staff[0].name.slice(0, 120);
  const users = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), '')) AS name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [raw],
  )) as Array<{ name?: string | null }>;
  return users[0]?.name?.slice(0, 120) || 'Manager';
}
