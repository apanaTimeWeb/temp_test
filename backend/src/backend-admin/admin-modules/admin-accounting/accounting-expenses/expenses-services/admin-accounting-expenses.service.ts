// RESPONSIBILITY: Service orchestrating expense records & categories.
// FLOW: AdminAccountingExpensesCommandController | AdminAccountingExpensesQueryController -> AdminAccountingExpensesService -> DataSource | AdminAccountingExpensesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  AdminAccountingExpenseApprovalDto,
  AdminAccountingExpenseCreateDto,
  AdminAccountingExpensesListQueryDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses.dto.js';
import {
  AdminAccountingExpensesConflictException,
  AdminAccountingExpensesDatabaseUnavailableException,
  AdminAccountingExpensesNotFoundException,
  AdminAccountingExpensesTransactionFailedException,
  AdminAccountingExpensesValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-accounting-expenses.service implementation.
 */
@Injectable()
export class AdminAccountingExpensesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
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

  /**
   * @description Executes listCategories operation.
   * @returns Promise resolving to the operation result.
   */
  async listCategories(libraryId?: string): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const items = await this.repository.listCategories(ds.manager, validLibraryId);
      return { success: true, message: 'ADMIN.EXPENSE_CATEGORIES_LISTED', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingExpensesTransactionFailedException();
    }
  }

  /**
   * @description Lists operating expenses for a tenant/branch with pagination and filters.
   * @returns Promise resolving to paginated ApiSuccess payload.
   */
  async listExpenses(
    libraryId?: string,
    branchId?: string,
    rawQuery?: AdminAccountingExpensesListQueryDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const page = rawQuery?.page && Number.isSafeInteger(Number(rawQuery.page)) && Number(rawQuery.page) >= 1 ? Number(rawQuery.page) : 1;
    const limitRaw = rawQuery?.limit && Number.isSafeInteger(Number(rawQuery.limit)) ? Number(rawQuery.limit) : 50;
    const limit = Math.min(100, Math.max(1, limitRaw));
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listExpenses(ds.manager, validLibraryId, validBranchId, {
        page,
        limit,
        status: rawQuery?.status,
        categoryId: rawQuery?.categoryId?.toLowerCase(),
        categoryName: rawQuery?.categoryName?.trim() || undefined,
        startDate: rawQuery?.startDate?.slice(0, 10),
        endDate: rawQuery?.endDate?.slice(0, 10),
        search: rawQuery?.search?.trim() || undefined,
      });
      return {
        success: true,
        message: 'ADMIN.EXPENSES_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingExpensesTransactionFailedException();
    }
  }

  /**
   * @description Executes createExpense operation.
   * @returns Promise resolving to the operation result.
   */
  async createExpense(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingExpensesValidationException('Invalid expense payload');
    const dto = plainToInstance(AdminAccountingExpenseCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingExpensesValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const branchId = dto.branchId.toLowerCase();
      const ownsBranch = await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, branchId);
      if (!ownsBranch) {
        throw new AdminAccountingExpensesValidationException('Branch not found or does not belong to this library');
      }

      let resolvedCategoryId: string | null = null;
      let resolvedCategoryName = dto.categoryName.trim();
      if (dto.categoryId) {
        const category = await this.repository.findActiveCategoryById(ds.manager, validLibraryId, dto.categoryId.toLowerCase());
        if (!category) {
          throw new AdminAccountingExpensesValidationException('Expense category not found or does not belong to this library');
        }
        resolvedCategoryId = category.id;
        resolvedCategoryName = category.name;
      }

      const created = await this.repository.createExpense(ds.manager, {
        libraryId: validLibraryId,
        branchId,
        expenseDate: dto.expenseDate.slice(0, 10),
        categoryId: resolvedCategoryId,
        categoryName: resolvedCategoryName,
        description: dto.description.trim(),
        amountMinor: dto.amountMinor,
        currency: dto.currency ?? 'INR',
        paidBy: dto.paidBy?.trim() || 'ADMIN',
        mode: dto.mode === 'BANK_TRANSFER' ? 'BANK' : dto.mode,
        vendorName: dto.vendorName?.trim() ?? null,
        receiptUrl: dto.receiptUrl?.trim() ?? null,
        isPettyCashRequest: dto.isPettyCashRequest ?? false,
        requestedBy: dto.requestedBy?.trim() ?? null,
        notes: dto.notes?.trim() ?? null,
      });
      return { success: true, message: 'ADMIN.EXPENSE_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingExpensesTransactionFailedException();
    }
  }

  /**
   * @description Loads single expense record by ID for tenant/branch.
   */
  async getExpenseById(
    libraryId: string | undefined,
    expenseId: string,
    branchId?: string,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(expenseId, 'expenseId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const expense = await this.repository.getExpenseById(ds.manager, validLibraryId, validId, validBranchId);
      if (!expense) throw new AdminAccountingExpensesNotFoundException();
      return { success: true, message: 'ADMIN.EXPENSE_RETRIEVED', data: expense, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingExpensesTransactionFailedException();
    }
  }

  async approveOrReject(
    libraryId: string | undefined,
    expenseId: string,
    rawInput: unknown,
    branchId?: string,
    trustedActorId?: string,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(expenseId, 'expenseId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingExpensesValidationException('Invalid approval payload');
    const dto = plainToInstance(AdminAccountingExpenseApprovalDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingExpensesValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const executeApproval = async (manager: typeof ds.manager) => {
        const existing = await this.repository.getExpenseById(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminAccountingExpensesNotFoundException();
        if (existing.status !== 'PENDING_APPROVAL') {
          throw new AdminAccountingExpensesConflictException('Expense request has already been processed');
        }
        const updated = await this.repository.approveOrReject(
          manager,
          validLibraryId,
          validId,
          dto.status,
          validActorId ?? (dto.approvedBy?.trim() || 'ADMIN'),
          dto.rejectionReason?.trim() ?? null,
          validBranchId,
        );
        if (!updated) throw new AdminAccountingExpensesConflictException('Expense request has already been processed');
        return updated;
      };
      const updated = typeof ds.transaction === 'function' ? await ds.transaction(executeApproval) : await executeApproval(ds.manager);
      return { success: true, message: 'ADMIN.EXPENSE_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingExpensesTransactionFailedException();
    }
  }

  /**
   * @description Soft-deletes an expense record within tenant/branch scope.
   */
  async deleteExpense(
    libraryId: string | undefined,
    expenseId: string,
    branchId?: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(expenseId, 'expenseId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const executeDelete = async (manager: typeof ds.manager) => {
        const deleted = await this.repository.softDeleteExpense(manager, validLibraryId, validId, validBranchId);
        if (!deleted) throw new AdminAccountingExpensesNotFoundException();
        return deleted;
      };
      const deleted = typeof ds.transaction === 'function' ? await ds.transaction(executeDelete) : await executeDelete(ds.manager);
      return { success: true, message: 'ADMIN.EXPENSE_DELETED', data: deleted, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingExpensesTransactionFailedException();
    }
  }
}
