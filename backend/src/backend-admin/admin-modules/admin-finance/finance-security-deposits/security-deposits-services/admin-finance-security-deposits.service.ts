// RESPONSIBILITY: Service orchestrating security deposits collection, deduction/settlement, ledger, audit, and outbox.
// FLOW: controllers -> AdminFinanceSecurityDepositsService -> AdminFinanceSecurityDepositsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_FINANCE_DEPOSIT_COLLECT_MODE_ALIASES,
  ADMIN_FINANCE_DEPOSIT_FINAL_STATUSES,
  ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY,
  ADMIN_FINANCE_SECURITY_DEPOSITS_EVENTS,
  ADMIN_FINANCE_SECURITY_DEPOSITS_MESSAGES,
  DEPOSIT_UUID_RE,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
import {
  AdminFinanceSecurityDepositCreateDto,
  AdminFinanceSecurityDepositSettleDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-dto/admin-finance-security-deposits.dto.js';
import {
  AdminFinanceDepositsConflictException,
  AdminFinanceDepositsDatabaseUnavailableException,
  AdminFinanceDepositsNotFoundException,
  AdminFinanceDepositsTransactionFailedException,
  AdminFinanceDepositsUnauthorizedException,
  AdminFinanceDepositsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-exceptions/admin-finance-security-deposits.exceptions.js';
import {
  isValidDepositCalendarDate,
  resolveSettleDeduction,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';
import { AdminFinanceSecurityDepositsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminFinanceSecurityDepositDomain,
  AdminFinanceSecurityDepositMemberOptionDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';
import type { AdminFinanceDepositActorContext } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-types/admin-finance-security-deposits.types.js';

@Injectable()
export class AdminFinanceSecurityDepositsService {
  private readonly logger = new Logger(AdminFinanceSecurityDepositsService.name);

  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceSecurityDepositsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !DEPOSIT_UUID_RE.test(trimmed)) {
      throw new AdminFinanceDepositsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertActor(actor?: AdminFinanceDepositActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !DEPOSIT_UUID_RE.test(actorId)) {
      throw new AdminFinanceDepositsUnauthorizedException('Authenticated actor ID is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceDepositsDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceDepositsValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const details = errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' }));
      throw new AdminFinanceDepositsValidationException('Validation failed', details);
    }
    return dto;
  }

  private assertCalendarDate(raw: string | undefined, field: string): string | undefined {
    const trimmed = raw?.trim();
    if (!trimmed) return undefined;
    if (!isValidDepositCalendarDate(trimmed)) throw new AdminFinanceDepositsValidationException(`Invalid ${field}; expected YYYY-MM-DD`);
    return trimmed;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    if (code === '23505') throw new AdminFinanceDepositsConflictException('Duplicate security deposit record conflict');
    if (code === '22P02' || code === '23503' || code === '23514') {
      throw new AdminFinanceDepositsValidationException('Invalid security deposit data reference or constraint');
    }
    const errName = err instanceof Error ? err.name : typeof err;
    this.logger.error(`SECURITY_DEPOSITS_DB_ERROR name=${errName} pgCode=${code || 'none'}`);
    throw new AdminFinanceDepositsTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    params: {
      libraryId: string;
      actorId: string;
      actorRole: string | null;
      eventType: string;
      resourceId: string;
      requestId: string;
      oldValue: Record<string, unknown> | null;
      newValue: Record<string, unknown>;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, {
      libraryId: params.libraryId,
      actorId: params.actorId,
      actorRole: params.actorRole,
      operation: params.eventType,
      resourceId: params.resourceId,
      requestId: params.requestId,
      oldValue: params.oldValue,
      newValue: params.newValue,
    });
    await this.repository.writeOutboxEvent(manager, {
      eventType: params.eventType,
      aggregateId: params.resourceId,
      payload: params.payload,
    });
  }

  /**
   * Lists tenant-scoped security deposits with strict calendar date filtering and escaped search.
   */
  async listDeposits(
    libraryId?: string,
    branchId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safeDateFrom = this.assertCalendarDate(dateFrom, 'dateFrom');
    const safeDateTo = this.assertCalendarDate(dateTo, 'dateTo');
    if (safeDateFrom && safeDateTo && safeDateFrom > safeDateTo) {
      throw new AdminFinanceDepositsValidationException('dateFrom must not be after dateTo');
    }
    const { page: safePage, limit: safeLimit } = parseNumberedPage({
      ...(page !== undefined ? { page } : {}),
      ...(limit !== undefined ? { limit } : {}),
    });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, {
        libraryId: validLibraryId,
        branchId: validBranchId,
        status: status?.trim() || undefined,
        page: safePage,
        limit: safeLimit,
        search: search?.trim() || undefined,
        dateFrom: safeDateFrom,
        dateTo: safeDateTo,
      });
      return {
        success: true,
        message: ADMIN_FINANCE_SECURITY_DEPOSITS_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists tenant-scoped member options for the security deposit collection picker. */
  async listMemberOptions(libraryId?: string, branchId?: string, search?: string, limit = 25): Promise<ApiSuccess<AdminFinanceSecurityDepositMemberOptionDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safeLimit = Math.min(Math.max(1, Number.isFinite(limit) ? Math.trunc(limit) : 25), 50);
    const ds = this.assertDb();
    try {
      const data = await this.repository.listMemberOptions(ds.manager, { libraryId: validLibraryId, branchId: validBranchId, search: search?.trim() || undefined, limit: safeLimit });
      return { success: true, message: ADMIN_FINANCE_SECURITY_DEPOSITS_MESSAGES.LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /**
   * Collects a refundable security deposit; enforces JWT actor and writes ledger, audit, and outbox.
   */
  async createDeposit(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminFinanceDepositActorContext,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminFinanceSecurityDepositCreateDto, rawInput);
    const collectedDate = this.assertCalendarDate(dto.collectedDate, 'collectedDate');
    if (!collectedDate) throw new AdminFinanceDepositsValidationException('Valid collectedDate is required');
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchId = dto.branchId.toLowerCase();
        const memberId = dto.memberId.toLowerCase();
        const ok = await this.repository.memberExists(manager, validLibraryId, branchId, memberId);
        if (!ok) throw new AdminFinanceDepositsNotFoundException('Member not found in branch');
        // FIN-13: Fail closed on currency mismatch even when admin_members.currency is NULL (resolve via tenant dominant currency/default).
        const resolvedMemberCurrency = await this.repository.resolveMemberCurrency(
          manager,
          validLibraryId,
          branchId,
          memberId,
          ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY,
        );
        const requestedCurrency = (dto.currency ?? resolvedMemberCurrency).trim().toUpperCase();
        if (requestedCurrency !== resolvedMemberCurrency) {
          throw new AdminFinanceDepositsValidationException(`Deposit currency (${requestedCurrency}) must match member currency (${resolvedMemberCurrency})`);
        }
        const overrideReason = dto.overrideReason?.trim() || null;
        if (!overrideReason && (await this.repository.findActiveHeldDeposit(manager, validLibraryId, branchId, memberId))) {
          throw new AdminFinanceDepositsConflictException('An active held security deposit already exists for this member in this branch');
        }
        const collectedByName = await this.repository.findActorDisplayName(manager, actorId);
        const normalizedMode = ADMIN_FINANCE_DEPOSIT_COLLECT_MODE_ALIASES[(dto.mode ?? 'CASH').trim().toUpperCase()] ?? 'CASH';
        const created = await this.repository.createDeposit(manager, {
          libraryId: validLibraryId,
          branchId,
          memberId,
          depositAmountMinor: dto.depositAmountMinor,
          currency: requestedCurrency,
          mode: normalizedMode,
          collectedBy: collectedByName,
          collectedDate,
          seatCode: dto.seatCode?.trim() ?? null,
          overrideReason,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_FINANCE_SECURITY_DEPOSITS_EVENTS.CREATED, resourceId: created.id, requestId, oldValue: null,
          newValue: { status: created.status, depositAmountMinor: created.depositAmountMinor, currency: created.currency, mode: normalizedMode, ...(overrideReason ? { overrideReason } : {}) },
          payload: { libraryId: validLibraryId, branchId: created.branchId, memberId: created.memberId, status: created.status, depositAmountMinor: created.depositAmountMinor, currency: created.currency, mode: normalizedMode },
        });
        return { success: true, message: ADMIN_FINANCE_SECURITY_DEPOSITS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /**
   * Records HELD deduction or settles deposit as REFUNDED/FORFEITED under row lock with ledger/audit/outbox.
   */
  async settleDeposit(
    libraryId: string | undefined,
    depositId: string,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminFinanceDepositActorContext,
  ): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(depositId, 'depositId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminFinanceSecurityDepositSettleDto, rawInput);
    const resolvedStatus = dto.status ?? dto.action;
    if (!resolvedStatus) throw new AdminFinanceDepositsValidationException('status or action is required');
    const requestedDeduction = dto.deductionAmountMinor ?? dto.deductedAmountMinor;
    const refundedDate = resolvedStatus === 'HELD' ? null : (this.assertCalendarDate(dto.refundedDate, 'refundedDate') ?? null);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminFinanceDepositsNotFoundException();
        if ((ADMIN_FINANCE_DEPOSIT_FINAL_STATUSES as readonly string[]).includes(existing.status)) {
          throw new AdminFinanceDepositsConflictException('Security deposit has already been settled');
        }
        const plan = resolveSettleDeduction(existing.status, existing.deposit_amount_minor, existing.deduction_amount_minor, resolvedStatus, requestedDeduction, dto.deductionDeltaMinor);
        if (!plan.ok) throw new AdminFinanceDepositsValidationException(plan.error);
        const incomingReason = dto.deductionReason?.trim();
        const deductionReason = incomingReason && incomingReason.length > 0 ? incomingReason : null;
        const refundMode = plan.status === 'REFUNDED' ? (dto.refundMode ?? 'CASH') : null;
        const transactionRef = plan.status === 'REFUNDED' ? (dto.transactionRef?.trim() || null) : null;
        const updated = await this.repository.settleDeposit(
          manager, validLibraryId, validId,
          { status: plan.status, deductionAmountMinor: plan.deductionAmountMinor, deductionDeltaMinor: plan.deductionDeltaMinor, appendDeductionReason: plan.appendDeductionReason, deductionReason, refundedDate, refundMode, transactionRef, actorId },
          validBranchId,
        );
        if (!updated) throw new AdminFinanceDepositsConflictException('Security deposit could not be settled');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_FINANCE_SECURITY_DEPOSITS_EVENTS.SETTLED, resourceId: updated.id, requestId,
          oldValue: { status: existing.status, deductionAmountMinor: String(existing.deduction_amount_minor) },
          newValue: { status: updated.status, deductionAmountMinor: updated.deductionAmountMinor, refundedDate: updated.refundedDate, refundMode, transactionRef },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, memberId: updated.memberId, previousStatus: existing.status, status: updated.status, depositAmountMinor: updated.depositAmountMinor, deductionAmountMinor: updated.deductionAmountMinor, currency: updated.currency, refundMode, transactionRef },
        });
        return { success: true, message: ADMIN_FINANCE_SECURITY_DEPOSITS_MESSAGES.SETTLED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
