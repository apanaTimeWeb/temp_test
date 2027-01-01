// RESPONSIBILITY: Service orchestrating manager branch expenses CRUD, dynamic categories, filtered CSV export, and audit/outbox.
// FLOW: ManagerAccountingExpensesControllers -> ManagerAccountingExpensesService -> Read/Write Repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';
import { MANAGER_EXPENSES_DEFAULT_TIMEZONE, MANAGER_EXPENSES_EVENTS, MANAGER_EXPENSES_EXPORT_PAGE_SIZE, MANAGER_EXPENSES_MAX_EXPORT_ROWS, MANAGER_EXPENSES_MESSAGES } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import {
  ManagerAccountingExpensesConflictException,
  ManagerAccountingExpensesDatabaseUnavailableException,
  ManagerAccountingExpensesForbiddenException,
  ManagerAccountingExpensesNotFoundException,
  ManagerAccountingExpensesTransactionFailedException,
  ManagerAccountingExpensesValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-exceptions/manager-accounting-expenses.exceptions.js';
import {
  escapeCsvCell,
  formatMinorToMajorCsv,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses.mapper.js';
import { recordExpenseAuditAndOutbox } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses-audit.helper.js';
import { ManagerAccountingExpensesReadRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses-read.repository.js';
import { ManagerAccountingExpensesRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type {
  CreateManagerExpenseDto,
  ManagerExpensesQueryDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';
import type {
  ManagerExpenseCategoryItem,
  ManagerExpenseDeleteResult,
  ManagerExpensesActorContext,
  ManagerExpensesExportResult,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-types/manager-accounting-expenses.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

@Injectable()
export class ManagerAccountingExpensesService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: ManagerAccountingExpensesReadRepository,
    private readonly repository: ManagerAccountingExpensesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerAccountingExpensesValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertValidDate(raw: string | undefined, field: string): string | undefined {
    if (!raw?.trim()) return undefined;
    const match = DATE_PREFIX_RE.exec(raw.trim());
    if (!match) throw new ManagerAccountingExpensesValidationException(`Valid ${field} date is required`);
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
      throw new ManagerAccountingExpensesValidationException(`Invalid calendar date for ${field}`);
    }
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerAccountingExpensesDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerExpensesActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAccountingExpensesForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private async verifyWriteBranch(em: EntityManager, libraryId: string, candidate: string | undefined): Promise<string> {
    const branchId = candidate ?? (await this.readRepository.getBranchContext(em, libraryId)).branchId ?? undefined;
    if (!branchId) throw new ManagerAccountingExpensesNotFoundException('No active branch found for expense.');
    if (!(await this.readRepository.branchBelongsToLibrary(em, libraryId, branchId))) {
      throw new ManagerAccountingExpensesNotFoundException('Target branch not found in authenticated library.');
    }
    return branchId;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgCode(err);
    if (pgCode === '23505') throw new ManagerAccountingExpensesConflictException('Duplicate expense conflict.');
    if (pgCode === '22P02' || pgCode === '22001' || pgCode === '22007' || pgCode === '22008' || pgCode === '23503') {
      throw new ManagerAccountingExpensesValidationException('Invalid expense reference or input format.');
    }
    throw new ManagerAccountingExpensesTransactionFailedException();
  }

  async listExpenses(
    libraryId: string | undefined,
    query: ManagerExpensesQueryDto,
    actor?: ManagerExpensesActorContext,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const dateFrom = this.assertValidDate(query.dateFrom, 'dateFrom');
    const dateTo = this.assertValidDate(query.dateTo, 'dateTo');
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new ManagerAccountingExpensesValidationException('dateFrom cannot be after dateTo');
    }
    const ds = this.assertDb();
    try {
      const result = await this.readRepository.listExpenses(ds.manager, validLibraryId, {
        ...query, branchId: validBranchId, dateFrom, dateTo,
      });
      return {
        success: true, message: MANAGER_EXPENSES_MESSAGES.LISTED, data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit), requestId: randomUUID(), statusCode: HttpStatus.OK,
      };
    } catch (err) { this.mapError(err); }
  }

  async listCategories(libraryId: string | undefined): Promise<ApiSuccess<ManagerExpenseCategoryItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const items = await this.readRepository.listActiveCategories(ds.manager, validLibraryId);
      return { success: true, message: MANAGER_EXPENSES_MESSAGES.LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapError(err); }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerExpensesQueryDto,
    actor?: ManagerExpensesActorContext,
  ): Promise<ApiSuccess<ManagerExpensesExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const dateFrom = this.assertValidDate(query.dateFrom, 'dateFrom');
    const dateTo = this.assertValidDate(query.dateTo, 'dateTo');
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new ManagerAccountingExpensesValidationException('dateFrom cannot be after dateTo');
    }
    const ds = this.assertDb();
    try {
      const rows: ManagerAccountingExpenseDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (rows.length < MANAGER_EXPENSES_MAX_EXPORT_ROWS) {
        const batch = await this.readRepository.listExpenses(ds.manager, validLibraryId, {
          branchId: validBranchId, status: query.status, mode: query.mode, category: query.category,
          search: query.search, dateFrom, dateTo, page, limit: MANAGER_EXPENSES_EXPORT_PAGE_SIZE,
        });
        totalMatching = batch.total;
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_EXPENSES_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_EXPENSES_MAX_EXPORT_ROWS);
      const truncated = totalMatching > bounded.length;
      const businessDate =
        (await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId)) ||
        new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_EXPENSES_DEFAULT_TIMEZONE }).format(new Date());
      const header = 'Date,Category,Description,Currency,Amount,Mode,Vendor,Voucher,Status';
      const lines = bounded.map((r) => {
        const cur = r.currency || 'INR';
        return [
          escapeCsvCell(r.expenseDate), escapeCsvCell(r.categoryName), escapeCsvCell(r.description),
          escapeCsvCell(cur), escapeCsvCell(formatMinorToMajorCsv(r.amountMinor, cur)),
          escapeCsvCell(r.mode), escapeCsvCell(r.vendorName ?? ''), escapeCsvCell(r.voucherNo ?? ''), escapeCsvCell(r.status),
        ].join(',');
      });
      return {
        success: true, message: MANAGER_EXPENSES_MESSAGES.EXPORTED,
        data: { filename: `manager-expenses-${businessDate}.csv`, csv: `\uFEFF${[header, ...lines].join('\r\n')}`, count: bounded.length, totalMatching, truncated },
        requestId: randomUUID(), statusCode: HttpStatus.OK,
      };
    } catch (err) { this.mapError(err); }
  }

  async createExpense(
    libraryId: string | undefined,
    dto: CreateManagerExpenseDto,
    actor?: ManagerExpensesActorContext,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const candidateBranchId = this.resolveBranchId(dto.branchId, actor);
    const validDate = this.assertValidDate(dto.expenseDate, 'expenseDate');
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const branchId = await this.verifyWriteBranch(em, validLibraryId, candidateBranchId);
        const requestedVoucher = dto.voucherNo?.trim();
        if (requestedVoucher && (await this.readRepository.existsByVoucherNo(em, validLibraryId, requestedVoucher))) {
          throw new ManagerAccountingExpensesConflictException('An expense with this voucher number already exists in this library.');
        }
        const category = dto.categoryId
          ? await this.readRepository.findActiveCategoryById(em, validLibraryId, dto.categoryId)
          : await this.readRepository.findActiveCategoryByName(em, validLibraryId, dto.categoryName);
        if (!category) {
          throw new ManagerAccountingExpensesValidationException('Active expense category not found in authenticated library.');
        }
        const categoryName = category.name.trim();
        const tenantToday = typeof this.readRepository.resolveTenantBusinessDate === 'function'
          ? await this.readRepository.resolveTenantBusinessDate(em, validLibraryId)
          : null;
        const expenseDate = validDate ?? tenantToday ?? new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_EXPENSES_DEFAULT_TIMEZONE }).format(new Date());
        if (tenantToday && expenseDate > tenantToday) {
          throw new ManagerAccountingExpensesValidationException('expenseDate cannot be in the future');
        }
        if (typeof this.readRepository.hasApprovedSettlementForDate === 'function' && (await this.readRepository.hasApprovedSettlementForDate(em, validLibraryId, branchId, expenseDate))) {
          throw new ManagerAccountingExpensesConflictException('Cannot record an expense on a date whose daily settlement is already APPROVED.');
        }
        const created = await this.repository.createExpense(em, validLibraryId, branchId, expenseDate, validActorId, dto, categoryName, category.id);
        await recordExpenseAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId, actorId: validActorId, actorRole, requestId,
          operation: 'EXPENSE_CREATED', eventType: MANAGER_EXPENSES_EVENTS.CREATED, resourceId: created.id,
          oldValue: null,
          newValue: { branchId, categoryName: created.categoryName, amountMinor: created.amountMinor, mode: created.mode, status: created.status },
          detail: `Manager expense created (${created.voucherNo ?? created.id})`,
        });
        return created;
      });
      return { success: true, message: MANAGER_EXPENSES_MESSAGES.CREATED, data, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) { this.mapError(err); }
  }

  async deleteExpense(
    libraryId: string | undefined,
    id: string,
    actor?: ManagerExpensesActorContext,
  ): Promise<ApiSuccess<ManagerExpenseDeleteResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    // INF-12: Allow canonical admin/owner/superadmin role aliases to manage branch pending expenses.
    const PRIVILEGED_EXPENSE_ROLES = new Set(['LIBRARY_OWNER', 'OWNER', 'LIBRARY_ADMIN', 'SUPERADMIN', 'SUPER_ADMIN', 'ADMIN']);
    const isAdmin =
      PRIVILEGED_EXPENSE_ROLES.has(actorRole) ||
      Boolean(actor?.roles?.some((r) => PRIVILEGED_EXPENSE_ROLES.has(r.trim().toUpperCase())));
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const outcome = await ds.transaction(async (em) => {
        const deleted = await this.repository.softDeleteExpense(em, validLibraryId, validId, jwtBranchId, {
          actorId: validActorId,
          isAdmin,
        });
        await recordExpenseAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: deleted.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'EXPENSE_DELETED', eventType: MANAGER_EXPENSES_EVENTS.DELETED, resourceId: deleted.id,
          oldValue: { status: deleted.previousStatus, amountMinor: deleted.amountMinor },
          newValue: { branchId: deleted.branchId, deleted: true },
          detail: `Manager expense soft-deleted (${deleted.id})`,
        });
        return { id: deleted.id, deleted: true };
      });
      return { success: true, message: MANAGER_EXPENSES_MESSAGES.DELETED, data: outcome, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.mapError(err); }
  }

  async getBranchContext(
    libraryId: string | undefined,
    actor?: ManagerExpensesActorContext,
    requestedBranchId?: string,
  ): Promise<ApiSuccess<{ branchId: string | null }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const effectiveBranchId = this.resolveBranchId(requestedBranchId, actor);
    const ds = this.assertDb();
    try {
      if (effectiveBranchId && !actor?.branchId && !(await this.readRepository.branchBelongsToLibrary(ds.manager, validLibraryId, effectiveBranchId))) {
        throw new ManagerAccountingExpensesNotFoundException('Target branch not found in authenticated library.');
      }
      const data = await this.readRepository.getBranchContext(ds.manager, validLibraryId, effectiveBranchId);
      return { success: true, message: MANAGER_EXPENSES_MESSAGES.BRANCH_CONTEXT, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapError(err); }
  }
}
