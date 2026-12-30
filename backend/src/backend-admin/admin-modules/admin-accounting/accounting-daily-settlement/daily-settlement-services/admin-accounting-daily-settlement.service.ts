// RESPONSIBILITY: Service orchestrating daily cash settlement submission, KPI reads, and transactional audit approval.
// FLOW: Query/Command Controllers -> AdminAccountingDailySettlementService -> DataSource (UnitOfWork) -> Read/Write Repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import { ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement-events.constants.js';
import {
  ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_SETTLEMENT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import { AdminAccountingDailySettlementCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement-create.dto.js';
import { AdminAccountingDailySettlementListQueryDto, type AdminAccountingDailySettlementKpisQueryDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement-query.dto.js';
import { AdminAccountingDailySettlementVerifyDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement-verify.dto.js';
import {
  AdminAccountingSettlementActorRequiredException,
  AdminAccountingSettlementBranchNotFoundException,
  AdminAccountingSettlementConflictException,
  AdminAccountingSettlementDatabaseUnavailableException,
  AdminAccountingSettlementInvalidDateRangeException,
  AdminAccountingSettlementNotFoundException,
  AdminAccountingSettlementTransactionFailedException,
  AdminAccountingSettlementValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-exceptions/admin-accounting-daily-settlement.exceptions.js';
import {
  buildSettlementAuditSnapshot,
  buildSettlementCashbookComparison,
  buildSettlementOutboxPayload,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-audit.helper.js';
import { AdminDailySettlementStatus } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.js';
import { AdminAccountingDailySettlementRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess, ValidationErrorItem } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingDailySettlementDomain,
  AdminAccountingDailySettlementKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function flattenValidationErrors(errors: ValidationError[], prefix = ''): ValidationErrorItem[] {
  const out: ValidationErrorItem[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) {
      for (const msg of Object.values(err.constraints)) out.push({ field, message: msg });
    }
    if (err.children && err.children.length > 0) out.push(...flattenValidationErrors(err.children, field));
  }
  return out;
}

@Injectable()
export class AdminAccountingDailySettlementService {
  private readonly logger = new Logger(AdminAccountingDailySettlementService.name);

  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAccountingDailySettlementRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminAccountingSettlementValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminAccountingSettlementDatabaseUnavailableException();
    return this.dataSource;
  }

  private mapUnexpectedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = err as { code?: unknown; driverError?: { code?: unknown } } | null;
    const code = typeof rec?.code === 'string' ? rec.code : typeof rec?.driverError?.code === 'string' ? rec.driverError.code : undefined;
    if (code === '23505') throw new AdminAccountingSettlementConflictException();
    if (code === '22P02' || code === '22003' || code === '22007' || code === '22008' || code === '23503' || code === '23514') throw new AdminAccountingSettlementValidationException('Invalid identifier or input format');
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error({ event: 'ADMIN_DAILY_SETTLEMENT_OPERATION_FAILED', errorName: errName, pgCode: code ?? null });
    throw new AdminAccountingSettlementTransactionFailedException();
  }

  /**
   * Lists daily settlements for a tenant/branch with validated pagination, date range, and filters.
   */
  async listSettlements(
    libraryId?: string,
    branchId?: string,
    rawQuery?: AdminAccountingDailySettlementListQueryDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const startDate = rawQuery?.startDate?.slice(0, 10);
    const endDate = rawQuery?.endDate?.slice(0, 10);
    if (startDate && endDate && startDate > endDate) throw new AdminAccountingSettlementInvalidDateRangeException();

    const page = rawQuery?.page && Number.isSafeInteger(Number(rawQuery.page)) && Number(rawQuery.page) >= 1 ? Number(rawQuery.page) : 1;
    const limitRaw = rawQuery?.limit && Number.isSafeInteger(Number(rawQuery.limit)) ? Number(rawQuery.limit) : 50;
    const limit = Math.min(100, Math.max(1, limitRaw));
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, validLibraryId, validBranchId, {
        page, limit, status: rawQuery?.status, startDate, endDate, search: rawQuery?.search?.trim() || undefined,
      });
      return {
        success: true,
        message: ADMIN_ACCOUNTING_SETTLEMENT_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /**
   * Creates a daily cash settlement atomically with branch ownership check, audit log, and outbox event.
   */
  async createSettlement(
    libraryId: string | undefined,
    rawInput: unknown,
    trustedActorId?: string,
    actorRole?: string,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!trustedActorId?.trim()) throw new AdminAccountingSettlementActorRequiredException();
    const validActorId = this.assertUuid(trustedActorId, 'actorId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingSettlementValidationException('Invalid settlement payload');
    const dto = plainToInstance(AdminAccountingDailySettlementCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingSettlementValidationException('Validation failed', flattenValidationErrors(errors));

    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const executeCreate = async (manager: EntityManager): Promise<AdminAccountingDailySettlementDomain> => {
        const branchId = dto.branchId.toLowerCase();
        const branchOk = await this.repository.branchBelongsToLibrary(manager, validLibraryId, branchId);
        if (!branchOk) throw new AdminAccountingSettlementBranchNotFoundException();
        const resolvedCurrency = (dto.currency ?? ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY).trim().toUpperCase();
        const settlementDate = dto.settlementDate.slice(0, 10);
        const tenantToday = typeof this.repository.getTenantTodayIso === 'function'
          ? await this.repository.getTenantTodayIso(manager, validLibraryId)
          : null;
        if (tenantToday && settlementDate > tenantToday) {
          throw new AdminAccountingSettlementValidationException('settlementDate cannot be in the future');
        }
        // FIN-05: Serialize sibling shift cashbook reads per branch+date inside the transaction before reading sibling shifts.
        await this.repository.acquireBranchDateLock(manager, validLibraryId, branchId, settlementDate);
        const serverCashbook = await this.repository.getServerCashbookSummary(manager, validLibraryId, branchId, settlementDate, resolvedCurrency, dto);
        const comparison = buildSettlementCashbookComparison(dto, serverCashbook);
        const createdRaw = await this.repository.createSettlement(manager, {
          libraryId: validLibraryId,
          branchId,
          settlementDate,
          shiftName: dto.shiftName.trim(),
          managerId: validActorId,
          managerName: dto.managerName?.trim() ?? null,
          openingCashMinor: dto.openingCashMinor,
          cashCollectedMinor: serverCashbook.cashCollectedMinor,
          upiCollectedMinor: serverCashbook.upiCollectedMinor,
          cardCollectedMinor: serverCashbook.cardCollectedMinor ?? '0',
          bankCollectedMinor: serverCashbook.bankCollectedMinor ?? '0',
          expensesPaidMinor: serverCashbook.cashExpensesMinor,
          actualHandoverCashMinor: dto.actualHandoverCashMinor,
          retainedFloatMinor: dto.retainedFloatMinor ?? 0,
          currency: serverCashbook.currency,
          bankDepositSlipUrl: dto.bankDepositSlipUrl?.trim() ?? null,
          bankReferenceNumber: dto.bankReferenceNumber?.trim() ?? null,
          managerNotes: dto.managerNotes?.trim() ?? null,
        });
        const created: AdminAccountingDailySettlementDomain = { ...createdRaw, serverCashbook };
        await this.repository.insertAuditLog(manager, {
          libraryId: validLibraryId, actorId: validActorId, actorRole: actorRole ?? 'ADMIN',
          operation: 'DAILY_SETTLEMENT_CREATED', resourceId: created.id, requestId, oldValue: null,
          newValue: buildSettlementAuditSnapshot(created, comparison),
          detail: 'Daily branch cash settlement submitted',
        });
        await this.repository.insertOutboxEvent(manager, {
          eventId: randomUUID(), eventType: ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS.CREATED, aggregateId: created.id,
          payload: buildSettlementOutboxPayload({ eventType: ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS.CREATED, libraryId: validLibraryId, actorId: validActorId, requestId, settlement: created, comparison }),
        });
        return created;
      };
      const created = typeof ds.transaction === 'function' ? await ds.transaction(executeCreate) : await executeCreate(ds.manager);
      return { success: true, message: ADMIN_ACCOUNTING_SETTLEMENT_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /**
   * Returns complete daily settlement KPI summary scoped to the authenticated library/branch and optional date/search filters.
   */
  async getKpis(
    libraryId?: string,
    branchId?: string,
    rawQuery?: AdminAccountingDailySettlementKpisQueryDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const startDate = rawQuery?.startDate?.slice(0, 10);
    const endDate = rawQuery?.endDate?.slice(0, 10);
    if (startDate && endDate && startDate > endDate) throw new AdminAccountingSettlementInvalidDateRangeException();
    const ds = this.assertDb();
    try {
      const kpis = await this.repository.getKpis(ds.manager, validLibraryId, validBranchId, {
        startDate,
        endDate,
        search: rawQuery?.search?.trim() || undefined,
      });
      return { success: true, message: ADMIN_ACCOUNTING_SETTLEMENT_MESSAGES.KPIS, data: kpis, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /**
   * Retrieves a single daily settlement record scoped to the authenticated library and optional branch.
   */
  async getSettlementById(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'settlementId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.repository.getById(ds.manager, validLibraryId, validId, validBranchId);
      if (!item) throw new AdminAccountingSettlementNotFoundException();
      return { success: true, message: ADMIN_ACCOUNTING_SETTLEMENT_MESSAGES.RETRIEVED, data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }

  /**
   * Verifies, approves, or flags discrepancy on a settlement under row lock with audit log and outbox event.
   */
  async verifySettlement(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    trustedActorId?: string,
    actorRole?: string,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'settlementId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!trustedActorId?.trim()) throw new AdminAccountingSettlementActorRequiredException();
    const validActorId = this.assertUuid(trustedActorId, 'actorId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingSettlementValidationException('Invalid verification payload');
    const dto = plainToInstance(AdminAccountingDailySettlementVerifyDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingSettlementValidationException('Validation failed', flattenValidationErrors(errors));
    const resolvedStatus = dto.status;
    if (!resolvedStatus) throw new AdminAccountingSettlementValidationException('status is required');
    if (resolvedStatus === AdminDailySettlementStatus.DISCREPANCY_FLAGGED && !dto.discrepancyReason?.trim()) {
      throw new AdminAccountingSettlementValidationException('discrepancyReason is required when flagging discrepancy');
    }

    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const executeVerify = async (manager: EntityManager): Promise<AdminAccountingDailySettlementDomain> => {
        const existing = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminAccountingSettlementNotFoundException();
        if (existing.status === AdminDailySettlementStatus.APPROVED) throw new AdminAccountingSettlementConflictException();
        // FIN-06: Maker-checker fails closed when submitter managerId is missing, and blocks actor matching either managerId or linked admin_staff.master_user_id (unless LIBRARY_OWNER).
        if (
          resolvedStatus === AdminDailySettlementStatus.APPROVED &&
          (actorRole ?? '').trim().toUpperCase() !== 'LIBRARY_OWNER'
        ) {
          const submitterId = existing.managerId?.trim().toLowerCase() ?? '';
          if (!submitterId) {
            throw new AdminAccountingSettlementConflictException('Maker-checker violation: settlement submitter identity is missing.');
          }
          const linkedMasterUserId = (await this.repository.findStaffMasterUserId(manager, validLibraryId, submitterId))?.trim().toLowerCase() ?? null;
          if (submitterId === validActorId || linkedMasterUserId === validActorId) {
            throw new AdminAccountingSettlementConflictException('Maker-checker violation: settlement submitter cannot approve their own settlement.');
          }
        }
        const actorDisplay = await this.repository.findActorDisplayName(manager, validActorId);
        const approverDisplay = actorDisplay ?? validActorId;
        const updated = await this.repository.verifySettlement(
          manager, validLibraryId, validId,
          { status: resolvedStatus, resolutionAction: dto.resolutionAction ?? null, approvedBy: approverDisplay, adminNotes: dto.adminNotes?.trim() ?? null, discrepancyReason: dto.discrepancyReason?.trim() ?? null, verifiedCashAmount: dto.verifiedCashAmount },
          validBranchId,
        );
        if (!updated) throw new AdminAccountingSettlementConflictException();
        const eventType = resolvedStatus === AdminDailySettlementStatus.APPROVED ? ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS.APPROVED : ADMIN_ACCOUNTING_DAILY_SETTLEMENT_EVENTS.DISCREPANCY_FLAGGED;
        await this.repository.insertAuditLog(manager, {
          libraryId: validLibraryId, actorId: validActorId, actorRole: actorRole ?? 'ADMIN',
          operation: resolvedStatus === AdminDailySettlementStatus.APPROVED ? 'DAILY_SETTLEMENT_APPROVED' : 'DAILY_SETTLEMENT_DISCREPANCY_FLAGGED',
          resourceId: updated.id, requestId,
          oldValue: buildSettlementAuditSnapshot(existing),
          newValue: buildSettlementAuditSnapshot(updated),
          detail: resolvedStatus === AdminDailySettlementStatus.APPROVED ? 'Daily settlement approved' : 'Daily settlement discrepancy flagged',
        });
        await this.repository.insertOutboxEvent(manager, {
          eventId: randomUUID(), eventType, aggregateId: updated.id,
          payload: buildSettlementOutboxPayload({ eventType, libraryId: validLibraryId, actorId: validActorId, requestId, settlement: updated }),
        });
        return updated;
      };
      const updated = typeof ds.transaction === 'function' ? await ds.transaction(executeVerify) : await executeVerify(ds.manager);
      return { success: true, message: ADMIN_ACCOUNTING_SETTLEMENT_MESSAGES.VERIFIED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapUnexpectedError(err);
    }
  }
}
