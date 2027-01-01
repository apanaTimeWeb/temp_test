// RESPONSIBILITY: Service orchestrating expense reads, categories, creation, approval, and soft-delete with transactional audit/outbox (Rule 8A.1, Rule 30, Rule 41).
// FLOW: Query/Command Controllers -> AdminAccountingExpensesService -> DataSource (UnitOfWork) -> Read/Write Repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import { ADMIN_ACCOUNTING_EXPENSES_EVENTS } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses-events.constants.js';
import {
  ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_EXPENSES_MESSAGES,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import { AdminAccountingExpenseApprovalDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-approval.dto.js';
import { AdminAccountingExpenseCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-create.dto.js';
import {
  AdminAccountingExpensesKpisQueryDto,
  AdminAccountingExpensesListQueryDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-query.dto.js';
import {
  AdminAccountingExpensesActorRequiredException,
  AdminAccountingExpensesBranchNotFoundException,
  AdminAccountingExpensesCategoryNotFoundException,
  AdminAccountingExpensesConflictException,
  AdminAccountingExpensesDatabaseUnavailableException,
  AdminAccountingExpensesInvalidDateRangeException,
  AdminAccountingExpensesNotFoundException,
  AdminAccountingExpensesTransactionFailedException,
  AdminAccountingExpensesValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';
import {
  buildExpenseAuditSnapshot,
  buildExpenseOutboxPayload,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-audit.helper.js';
import { AdminExpenseApprovalStatus } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-expense.entity.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';
import {
  executeCreateExpenseCategory,
  executeDeleteExpenseCategory,
  executeSeedDefaultExpenseCategories,
  executeUpdateExpenseCategory,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses-category.helper.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess, ValidationErrorItem } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
  AdminAccountingExpensesKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function flattenValidationErrors(errors: ValidationError[], prefix = ''): ValidationErrorItem[] {
  const out: ValidationErrorItem[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) for (const msg of Object.values(err.constraints)) out.push({ field, message: msg });
    if (err.children && err.children.length > 0) out.push(...flattenValidationErrors(err.children, field));
  }
  return out;
}

@Injectable()
export class AdminAccountingExpensesService {
  private readonly logger = new Logger(AdminAccountingExpensesService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAccountingExpensesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminAccountingExpensesValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminAccountingExpensesDatabaseUnavailableException();
    return this.dataSource;
  }

  private mapUnexpectedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = err as { code?: unknown; driverError?: { code?: unknown } } | null;
    const code = typeof rec?.code === 'string' ? rec.code : typeof rec?.driverError?.code === 'string' ? rec.driverError.code : undefined;
    if (code === '23505') throw new AdminAccountingExpensesConflictException();
    if (code === '22P02' || code === '22003' || code === '22007' || code === '22008' || code === '23503' || code === '23514') throw new AdminAccountingExpensesValidationException('Invalid identifier or input format');
    this.logger.error(JSON.stringify({ event: 'admin_accounting_expenses_unexpected_error', errorName: err instanceof Error ? err.name : typeof err, pgCode: code ?? null }));
    throw new AdminAccountingExpensesTransactionFailedException();
  }

  /** Lists expense categories scoped to the authenticated library. */
  async listCategories(libraryId?: string): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const items = await this.repository.listCategories(ds.manager, validLibraryId);
      return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.CATEGORIES_LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /** Creates a tenant-scoped custom expense category. */
  async createCategory(libraryId: string | undefined, rawInput: unknown, trustedActorId?: string, actorRole?: string): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain>> {
    try { return await executeCreateExpenseCategory({ ds: this.assertDb(), repository: this.repository, libraryId: this.assertUuid(libraryId, 'libraryId'), actorId: trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : null, actorRole, rawInput }); } catch (err) { this.mapUnexpectedError(err); }
  }

  /** Updates a tenant-scoped custom expense category. */
  async updateCategory(libraryId: string | undefined, categoryId: string, rawInput: unknown, trustedActorId?: string, actorRole?: string): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain>> {
    try { return await executeUpdateExpenseCategory({ ds: this.assertDb(), repository: this.repository, libraryId: this.assertUuid(libraryId, 'libraryId'), categoryId: this.assertUuid(categoryId, 'categoryId'), actorId: trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : null, actorRole, rawInput }); } catch (err) { this.mapUnexpectedError(err); }
  }

  /** Soft-deletes a tenant-scoped expense category guarded against active expense references. */
  async deleteCategory(libraryId: string | undefined, categoryId: string, trustedActorId?: string, actorRole?: string): Promise<ApiSuccess<{ id: string }>> {
    try { return await executeDeleteExpenseCategory({ ds: this.assertDb(), repository: this.repository, libraryId: this.assertUuid(libraryId, 'libraryId'), categoryId: this.assertUuid(categoryId, 'categoryId'), actorId: trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : null, actorRole }); } catch (err) { this.mapUnexpectedError(err); }
  }

  /** Idempotently seeds starter expense categories for the tenant library. */
  async seedDefaultCategories(libraryId: string | undefined, currency?: string, trustedActorId?: string, actorRole?: string): Promise<ApiSuccess<{ createdCount: number; categories: AdminAccountingExpenseCategoryDomain[] }>> {
    try { return await executeSeedDefaultExpenseCategories({ ds: this.assertDb(), repository: this.repository, libraryId: this.assertUuid(libraryId, 'libraryId'), actorId: trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : null, actorRole, currency }); } catch (err) { this.mapUnexpectedError(err); }
  }

  /** Lists operating expenses for a tenant/branch with validated pagination, date range, and filters. */
  async listExpenses(libraryId?: string, branchId?: string, rawQuery?: AdminAccountingExpensesListQueryDto): Promise<ApiSuccess<AdminAccountingExpenseDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const startDate = rawQuery?.startDate?.slice(0, 10);
    const endDate = rawQuery?.endDate?.slice(0, 10);
    if (startDate && endDate && startDate > endDate) throw new AdminAccountingExpensesInvalidDateRangeException();
    const page = rawQuery?.page && Number.isSafeInteger(Number(rawQuery.page)) && Number(rawQuery.page) >= 1 ? Number(rawQuery.page) : 1;
    const limit = Math.min(100, Math.max(1, rawQuery?.limit && Number.isSafeInteger(Number(rawQuery.limit)) ? Number(rawQuery.limit) : 50));
    try {
      const { items, total } = await this.repository.listExpenses(this.assertDb().manager, validLibraryId, validBranchId, {
        page, limit, status: rawQuery?.status, categoryId: rawQuery?.categoryId?.toLowerCase(),
        categoryName: rawQuery?.categoryName?.trim() || undefined, startDate, endDate, search: rawQuery?.search?.trim() || undefined,
      });
      return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapUnexpectedError(err); }
  }

  /** Aggregates BigInt expense KPIs in tenant_tz grouped by currency without collapsing on status tab switches. */
  async getExpenseKpis(libraryId?: string, branchId?: string, rawQuery?: AdminAccountingExpensesKpisQueryDto): Promise<ApiSuccess<AdminAccountingExpensesKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const startDate = rawQuery?.startDate?.slice(0, 10);
    const endDate = rawQuery?.endDate?.slice(0, 10);
    if (startDate && endDate && startDate > endDate) throw new AdminAccountingExpensesInvalidDateRangeException();
    try {
      const data = await this.repository.getExpenseKpis(this.assertDb().manager, validLibraryId, validBranchId, {
        categoryId: rawQuery?.categoryId?.toLowerCase(), categoryName: rawQuery?.categoryName?.trim() || undefined,
        startDate, endDate, search: rawQuery?.search?.trim() || undefined,
      });
      return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.KPIS_RETRIEVED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapUnexpectedError(err); }
  }

  /** Records an operating expense atomically with branch/category ownership checks, audit log, and outbox event. */
  async createExpense(
    libraryId: string | undefined,
    rawInput: unknown,
    trustedActorId?: string,
    actorRole?: string,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!trustedActorId?.trim()) throw new AdminAccountingExpensesActorRequiredException();
    const validActorId = this.assertUuid(trustedActorId, 'actorId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingExpensesValidationException('Invalid expense payload');
    const dto = plainToInstance(AdminAccountingExpenseCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingExpensesValidationException('Validation failed', flattenValidationErrors(errors));

    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const executeCreate = async (manager: EntityManager): Promise<AdminAccountingExpenseDomain> => {
        const branchId = dto.branchId.toLowerCase();
        if (!(await this.repository.branchBelongsToLibrary(manager, validLibraryId, branchId))) {
          throw new AdminAccountingExpensesBranchNotFoundException();
        }
        const expenseDate = dto.expenseDate.slice(0, 10);
        const tenantToday = typeof this.repository.getTenantTodayIso === 'function'
          ? await this.repository.getTenantTodayIso(manager, validLibraryId)
          : null;
        if (tenantToday && expenseDate > tenantToday) {
          throw new AdminAccountingExpensesValidationException('expenseDate cannot be in the future');
        }
        if (typeof this.repository.hasApprovedSettlementForDate === 'function' && (await this.repository.hasApprovedSettlementForDate(manager, validLibraryId, branchId, expenseDate))) {
          throw new AdminAccountingExpensesConflictException('Cannot record an expense on a date whose daily settlement is already APPROVED.');
        }
        let resolvedCategoryId: string | null = null;
        let resolvedCategoryName = dto.categoryName.trim();
        if (dto.categoryId) {
          const category = await this.repository.findActiveCategoryById(manager, validLibraryId, dto.categoryId.toLowerCase());
          if (!category) throw new AdminAccountingExpensesCategoryNotFoundException();
          resolvedCategoryId = category.id;
          resolvedCategoryName = category.name;
        }
        // FIN-10: Never trust client-supplied dto.requestedBy; persist verified JWT actorId for maker-checker integrity.
        const created = await this.repository.createExpense(manager, {
          libraryId: validLibraryId, branchId, expenseDate: dto.expenseDate.slice(0, 10),
          categoryId: resolvedCategoryId, categoryName: resolvedCategoryName, description: dto.description.trim(),
          amountMinor: dto.amountMinor, currency: dto.currency ?? ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY,
          paidBy: dto.paidBy?.trim() || 'ADMIN', mode: dto.mode === 'BANK_TRANSFER' ? 'BANK' : dto.mode,
          vendorName: dto.vendorName?.trim() ?? null, receiptUrl: dto.receiptUrl?.trim() ?? null,
          isPettyCashRequest: dto.isPettyCashRequest ?? false, requestedBy: validActorId, notes: dto.notes?.trim() ?? null, actorRole: actorRole ?? 'ADMIN',
        });
        await this.repository.insertAuditLog(manager, {
          libraryId: validLibraryId, actorId: validActorId, actorRole: actorRole ?? 'ADMIN',
          operation: 'EXPENSE_CREATED', resourceId: created.id, requestId, oldValue: null,
          newValue: buildExpenseAuditSnapshot(created), detail: 'Operating expense recorded',
        });
        await this.repository.insertOutboxEvent(manager, {
          eventId: randomUUID(), eventType: ADMIN_ACCOUNTING_EXPENSES_EVENTS.CREATED, aggregateId: created.id,
          payload: buildExpenseOutboxPayload({ eventType: ADMIN_ACCOUNTING_EXPENSES_EVENTS.CREATED, libraryId: validLibraryId, branchId: created.branchId, expenseId: created.id, actorId: validActorId, requestId, status: created.status, amountMinor: created.amountMinor, currency: created.currency, voucherNo: created.voucherNo }),
        });
        return created;
      };
      const created = typeof ds.transaction === 'function' ? await ds.transaction(executeCreate) : await executeCreate(ds.manager);
      return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /** Loads a single expense record by ID within tenant/branch scope. */
  async getExpenseById(libraryId: string | undefined, expenseId: string, branchId?: string): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(expenseId, 'expenseId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const expense = await this.repository.getExpenseById(ds.manager, validLibraryId, validId, validBranchId);
      if (!expense) throw new AdminAccountingExpensesNotFoundException();
      return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.RETRIEVED, data: expense, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /** Approves or rejects a pending expense under row lock with verified JWT actorId, audit log, and outbox event. */
  async approveOrReject(
    libraryId: string | undefined,
    expenseId: string,
    rawInput: unknown,
    branchId?: string,
    trustedActorId?: string,
    actorRole?: string,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(expenseId, 'expenseId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!trustedActorId?.trim()) throw new AdminAccountingExpensesActorRequiredException();
    const validActorId = this.assertUuid(trustedActorId, 'actorId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingExpensesValidationException('Invalid approval payload');
    const dto = plainToInstance(AdminAccountingExpenseApprovalDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingExpensesValidationException('Validation failed', flattenValidationErrors(errors));

    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const executeApproval = async (manager: EntityManager): Promise<AdminAccountingExpenseDomain> => {
        const existing = await this.repository.getExpenseByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminAccountingExpensesNotFoundException();
        if (existing.status !== AdminExpenseApprovalStatus.PENDING_APPROVAL) throw new AdminAccountingExpensesConflictException();
        const approverDisplay = (await this.repository.findActorDisplayName(manager, validActorId)) ?? validActorId;
        const reqBy = existing.requestedBy?.trim().toLowerCase() ?? '';
        const dispLower = approverDisplay.trim().toLowerCase();
        // FIN-10: Block self-approval unconditionally (fail closed on blank requester; no 'admin' display-name exemption).
        if (
          dto.status === AdminExpenseApprovalStatus.APPROVED &&
          (!reqBy || reqBy === validActorId.toLowerCase() || (dispLower.length > 0 && reqBy === dispLower))
        ) {
          throw new AdminAccountingExpensesConflictException();
        }
        if (dto.status === AdminExpenseApprovalStatus.APPROVED) {
          const lockedDayRows = (await manager.query(
            `SELECT id FROM public.admin_daily_settlements
              WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
                AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
            [validLibraryId, existing.branchId, String(existing.expenseDate).slice(0, 10)],
          )) as Array<{ id: string }>;
          if (lockedDayRows.length > 0) {
            throw new AdminAccountingExpensesConflictException('Daily settlement for this date is APPROVED and locked; expenses cannot be approved.');
          }
        }
        const updated = await this.repository.approveOrReject(manager, validLibraryId, validId, dto.status, approverDisplay, dto.rejectionReason?.trim() ?? null, validBranchId);
        if (!updated) throw new AdminAccountingExpensesConflictException();
        const eventType = dto.status === AdminExpenseApprovalStatus.APPROVED ? ADMIN_ACCOUNTING_EXPENSES_EVENTS.APPROVED : ADMIN_ACCOUNTING_EXPENSES_EVENTS.REJECTED;
        await this.repository.insertAuditLog(manager, {
          libraryId: validLibraryId, actorId: validActorId, actorRole: actorRole ?? 'ADMIN',
          operation: dto.status === AdminExpenseApprovalStatus.APPROVED ? 'EXPENSE_APPROVED' : 'EXPENSE_REJECTED',
          resourceId: updated.id, requestId,
          oldValue: buildExpenseAuditSnapshot(existing),
          newValue: buildExpenseAuditSnapshot(updated),
          detail: dto.status === AdminExpenseApprovalStatus.APPROVED ? 'Expense request approved' : 'Expense request rejected',
        });
        await this.repository.insertOutboxEvent(manager, {
          eventId: randomUUID(), eventType, aggregateId: updated.id,
          payload: buildExpenseOutboxPayload({ eventType, libraryId: validLibraryId, branchId: updated.branchId, expenseId: updated.id, actorId: validActorId, requestId, status: updated.status, amountMinor: updated.amountMinor, currency: updated.currency, voucherNo: updated.voucherNo }),
        });
        return updated;
      };
      const updated = typeof ds.transaction === 'function' ? await ds.transaction(executeApproval) : await executeApproval(ds.manager);
      return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /** Soft-deletes an expense record atomically with audit log and outbox event. */
  async deleteExpense(libraryId: string | undefined, expenseId: string, branchId?: string, trustedActorId?: string, actorRole?: string): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(expenseId, 'expenseId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : null;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const executeDelete = async (manager: EntityManager): Promise<{ id: string }> => {
        const existing = await this.repository.getExpenseByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminAccountingExpensesNotFoundException();
        if (existing.status !== AdminExpenseApprovalStatus.PENDING_APPROVAL) throw new AdminAccountingExpensesConflictException();
        const deleted = await this.repository.softDeleteExpense(manager, validLibraryId, validId, validBranchId);
        if (!deleted) throw new AdminAccountingExpensesConflictException();
        await this.repository.insertAuditLog(manager, {
          libraryId: validLibraryId, actorId: validActorId, actorRole: actorRole ?? 'ADMIN', operation: 'EXPENSE_DELETED', resourceId: deleted.id, requestId,
          oldValue: { deleted: false, branchId: deleted.branchId, status: deleted.status, amountMinor: deleted.amountMinor, currency: deleted.currency, voucherNo: deleted.voucherNo },
          newValue: { deleted: true, branchId: deleted.branchId, voucherNo: deleted.voucherNo }, detail: 'Expense record soft-deleted',
        });
        await this.repository.insertOutboxEvent(manager, {
          eventId: randomUUID(), eventType: ADMIN_ACCOUNTING_EXPENSES_EVENTS.DELETED, aggregateId: deleted.id,
          payload: buildExpenseOutboxPayload({ eventType: ADMIN_ACCOUNTING_EXPENSES_EVENTS.DELETED, libraryId: validLibraryId, branchId: deleted.branchId, expenseId: deleted.id, actorId: validActorId, requestId, status: deleted.status, amountMinor: deleted.amountMinor, currency: deleted.currency, voucherNo: deleted.voucherNo }),
        });
        return { id: deleted.id };
      };
      const deleted = typeof ds.transaction === 'function' ? await ds.transaction(executeDelete) : await executeDelete(ds.manager);
      return { success: true, message: ADMIN_ACCOUNTING_EXPENSES_MESSAGES.DELETED, data: deleted, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.mapUnexpectedError(err); }
  }
}
