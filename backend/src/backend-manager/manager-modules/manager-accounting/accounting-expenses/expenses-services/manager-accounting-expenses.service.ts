// RESPONSIBILITY: Service orchestrating manager branch expenses CRUD and CSV export.
// FLOW: ManagerAccountingExpensesCommandController | ManagerAccountingExpensesQueryController -> ManagerAccountingExpensesService -> DataSource | ManagerAccountingExpensesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAccountingExpensesDatabaseUnavailableException,
  ManagerAccountingExpensesTransactionFailedException,
  ManagerAccountingExpensesValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-exceptions/manager-accounting-expenses.exceptions.js';
import { ManagerAccountingExpensesRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type {
  CreateManagerExpenseDto,
  ManagerExpensesQueryDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-accounting-expenses.service implementation.
 */
@Injectable()
export class ManagerAccountingExpensesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAccountingExpensesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAccountingExpensesValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAccountingExpensesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listExpenses(
    libraryId: string | undefined,
    query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listExpenses(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.EXPENSES_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingExpensesTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listExpenses(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Date', 'Category', 'Description', 'Amount', 'Mode', 'Vendor', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.expenseDate),
          escape(r.categoryName),
          escape(r.description),
          String(r.amountMinor),
          escape(r.mode),
          escape(r.vendorName ?? ''),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.EXPENSES_EXPORTED',
        data: {
          filename: `manager-expenses-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingExpensesTransactionFailedException();
    }
  }

  async createExpense(
    libraryId: string | undefined,
    dto: CreateManagerExpenseDto,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction(async (em) => {
        const resolvedBranchId =
          dto.branchId ?? (await this.repository.getBranchContext(em, validLibraryId)).branchId ?? undefined;
        if (!resolvedBranchId) {
          throw new ManagerAccountingExpensesValidationException('Valid branchId UUID is required');
        }
        return this.repository.createExpense(em, validLibraryId, { ...dto, branchId: resolvedBranchId });
      });
      return {
        success: true,
        message: 'MANAGER.EXPENSE_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingExpensesTransactionFailedException();
    }
  }

  async deleteExpense(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.softDeleteExpense(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.EXPENSE_DELETED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingExpensesTransactionFailedException();
    }
  }

  async getBranchContext(
    libraryId: string | undefined,
  ): Promise<ApiSuccess<{ branchId: string | null }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getBranchContext(ds.manager, validLibraryId);
      return {
        success: true,
        message: 'MANAGER.EXPENSES_BRANCH_CONTEXT',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingExpensesTransactionFailedException();
    }
  }
}
