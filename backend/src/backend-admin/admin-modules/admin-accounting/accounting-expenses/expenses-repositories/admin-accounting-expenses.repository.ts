// RESPONSIBILITY: Thin repository facade preserving DI compatibility over concern-split read/write repositories (Rule 7).
// FLOW: AdminAccountingExpensesService -> AdminAccountingExpensesRepository -> ReadRepository | WriteRepository

import { Injectable } from '@nestjs/common';

import { AdminAccountingExpensesReadRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-read.repository.js';
import { AdminAccountingExpensesWriteRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-write.repository.js';
import {
  insertExpenseCategoryRow,
  seedDefaultExpenseCategoryRows,
  softDeleteExpenseCategoryRow,
  updateExpenseCategoryRow,
  type CreateExpenseCategoryInput,
  type UpdateExpenseCategoryInput,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-category-write.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
  AdminAccountingExpensesKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import type {
  CreateExpenseInput,
  DeletedExpenseSnapshot,
  ExpenseAuditLogInput,
  ExpenseKpiFilters,
  ExpenseListFilters,
  ExpenseListResult,
  ExpenseOutboxEventInput,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-types/admin-accounting-expenses.types.js';

@Injectable()
export class AdminAccountingExpensesRepository {
  private readonly readRepo: AdminAccountingExpensesReadRepository;
  private readonly writeRepo: AdminAccountingExpensesWriteRepository;

  constructor(
    readRepo?: AdminAccountingExpensesReadRepository,
    writeRepo?: AdminAccountingExpensesWriteRepository,
  ) {
    this.readRepo = readRepo ?? new AdminAccountingExpensesReadRepository();
    this.writeRepo = writeRepo ?? new AdminAccountingExpensesWriteRepository();
  }

  /** Verifies a branch belongs to the tenant library. */
  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return this.readRepo.branchBelongsToLibrary(manager, libraryId, branchId);
  }

  /** Returns the current YYYY-MM-DD business date in the tenant library timezone. */
  async getTenantTodayIso(manager: EntityManager, libraryId: string): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(timezone), ''), 'Asia/Kolkata'))::date::text AS today
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ today?: string }>;
    return rows[0]?.today ? rows[0].today.slice(0, 10) : null;
  }

  /** Returns true if the branch+date already has an APPROVED daily settlement. */
  async hasApprovedSettlementForDate(manager: EntityManager, libraryId: string, branchId: string, expenseDate: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, expenseDate],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Resolves a non-deleted actor display name by UUID. */
  findActorDisplayName(manager: EntityManager, actorId: string): Promise<string | null> {
    return this.readRepo.findActorDisplayName(manager, actorId);
  }

  /** Resolves a non-deleted expense category owned by the tenant. */
  findActiveCategoryById(manager: EntityManager, libraryId: string, categoryId: string): Promise<{ id: string; name: string } | null> {
    return this.readRepo.findActiveCategoryById(manager, libraryId, categoryId);
  }

  /** Lists expense categories ordered deterministically. */
  listCategories(manager: EntityManager, libraryId: string): Promise<AdminAccountingExpenseCategoryDomain[]> {
    return this.readRepo.listCategories(manager, libraryId);
  }

  /** Lists operating expenses with pagination and filters. */
  listExpenses(manager: EntityManager, libraryId: string, branchId?: string, filters?: ExpenseListFilters): Promise<ExpenseListResult> {
    return this.readRepo.listExpenses(manager, libraryId, branchId, filters);
  }

  /** Aggregates currency-grouped BigInt expense KPIs in tenant_tz. */
  getExpenseKpis(manager: EntityManager, libraryId: string, branchId?: string, filters?: ExpenseKpiFilters): Promise<AdminAccountingExpensesKpisDomain> {
    return this.readRepo.getExpenseKpis(manager, libraryId, branchId, filters);
  }

  /** Loads a single non-deleted expense by ID. */
  getExpenseById(manager: EntityManager, libraryId: string, expenseId: string, branchId?: string): Promise<AdminAccountingExpenseDomain | null> {
    return this.readRepo.getExpenseById(manager, libraryId, expenseId, branchId);
  }

  /** Locks and loads a single expense inside an active DB transaction. */
  getExpenseByIdForUpdate(manager: EntityManager, libraryId: string, expenseId: string, branchId?: string): Promise<AdminAccountingExpenseDomain | null> {
    return this.readRepo.getExpenseByIdForUpdate(manager, libraryId, expenseId, branchId);
  }

  /** Creates a custom tenant-scoped expense category. */
  createCategory(manager: EntityManager, input: CreateExpenseCategoryInput): Promise<AdminAccountingExpenseCategoryDomain> {
    return insertExpenseCategoryRow(manager, input);
  }

  /** Updates a custom tenant-scoped expense category. */
  updateCategory(manager: EntityManager, input: UpdateExpenseCategoryInput): Promise<{ previous: AdminAccountingExpenseCategoryDomain; updated: AdminAccountingExpenseCategoryDomain }> {
    return updateExpenseCategoryRow(manager, input);
  }

  /** Soft-deletes a tenant-scoped expense category if no active expenses reference it. */
  softDeleteCategory(manager: EntityManager, libraryId: string, categoryId: string): Promise<AdminAccountingExpenseCategoryDomain> {
    return softDeleteExpenseCategoryRow(manager, libraryId, categoryId);
  }

  /** Idempotently seeds default starter expense categories for the tenant library. */
  seedDefaultCategories(
    manager: EntityManager,
    libraryId: string,
    currency: string,
    presets: ReadonlyArray<{ readonly name: string; readonly color: string }>,
  ): Promise<AdminAccountingExpenseCategoryDomain[]> {
    return seedDefaultExpenseCategoryRows(manager, libraryId, currency, presets);
  }

  /** Creates a new expense record. */
  createExpense(manager: EntityManager, input: CreateExpenseInput): Promise<AdminAccountingExpenseDomain> {
    return this.writeRepo.createExpense(manager, input);
  }

  /** Approves or rejects a pending expense record. */
  approveOrReject(
    manager: EntityManager,
    libraryId: string,
    expenseId: string,
    status: 'APPROVED' | 'REJECTED',
    approvedBy: string,
    rejectionReason: string | null,
    branchId?: string,
  ): Promise<AdminAccountingExpenseDomain | null> {
    return this.writeRepo.approveOrReject(manager, libraryId, expenseId, status, approvedBy, rejectionReason, branchId);
  }

  /** Soft-deletes an expense record and returns its audit snapshot. */
  softDeleteExpense(manager: EntityManager, libraryId: string, expenseId: string, branchId?: string): Promise<DeletedExpenseSnapshot | null> {
    return this.writeRepo.softDeleteExpense(manager, libraryId, expenseId, branchId);
  }

  /** Inserts a redacted audit log row inside the active DB transaction. */
  insertAuditLog(manager: EntityManager, input: ExpenseAuditLogInput): Promise<void> {
    return this.writeRepo.insertAuditLog(manager, input);
  }

  /** Inserts a durable outbox event inside the active DB transaction. */
  insertOutboxEvent(manager: EntityManager, input: ExpenseOutboxEventInput): Promise<void> {
    return this.writeRepo.insertOutboxEvent(manager, input);
  }
}
