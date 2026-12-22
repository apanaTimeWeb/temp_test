// RESPONSIBILITY: Service orchestrating member refund listing, creation, status transitions, ledger, audit, and outbox.
// FLOW: controllers -> AdminFinanceRefundsService -> AdminFinanceRefundsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_FINANCE_REFUND_FINAL_STATUSES,
  ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY,
  ADMIN_FINANCE_REFUNDS_EVENTS,
  ADMIN_FINANCE_REFUNDS_MESSAGES,
  REFUND_UUID_RE,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';
import { AdminFinanceRefundCreateDto, AdminFinanceRefundStatusDto } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-dto/admin-finance-refunds.dto.js';
import {
  AdminFinanceRefundsConflictException,
  AdminFinanceRefundsDatabaseUnavailableException,
  AdminFinanceRefundsNotFoundException,
  AdminFinanceRefundsTransactionFailedException,
  AdminFinanceRefundsUnauthorizedException,
  AdminFinanceRefundsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-exceptions/admin-finance-refunds.exceptions.js';
import { isValidRefundCalendarDate } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';
import { AdminFinanceRefundsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';
import type { AdminFinanceRefundActorContext } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-types/admin-finance-refunds.types.js';

@Injectable()
export class AdminFinanceRefundsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceRefundsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !REFUND_UUID_RE.test(trimmed)) {
      throw new AdminFinanceRefundsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertActor(actor?: AdminFinanceRefundActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !REFUND_UUID_RE.test(actorId)) {
      throw new AdminFinanceRefundsUnauthorizedException('Authenticated actor ID is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceRefundsDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceRefundsValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const details = errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' }));
      throw new AdminFinanceRefundsValidationException('Validation failed', details);
    }
    return dto;
  }

  private assertCalendarDate(raw: string | undefined, field: string): string | undefined {
    const trimmed = raw?.trim();
    if (!trimmed) return undefined;
    if (!isValidRefundCalendarDate(trimmed)) throw new AdminFinanceRefundsValidationException(`Invalid ${field}; expected YYYY-MM-DD`);
    return trimmed;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    if (code === '23505') throw new AdminFinanceRefundsConflictException('Duplicate refund record conflict');
    if (code === '22P02' || code === '23503' || code === '23514') {
      throw new AdminFinanceRefundsValidationException('Invalid refund data reference or constraint');
    }
    throw new AdminFinanceRefundsTransactionFailedException();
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
   * Lists tenant-scoped refunds with strict calendar date filtering and escaped search.
   */
  async listRefunds(
    libraryId?: string,
    branchId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safeDateFrom = this.assertCalendarDate(dateFrom, 'dateFrom');
    const safeDateTo = this.assertCalendarDate(dateTo, 'dateTo');
    if (safeDateFrom && safeDateTo && safeDateFrom > safeDateTo) {
      throw new AdminFinanceRefundsValidationException('dateFrom must not be after dateTo');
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
        message: ADMIN_FINANCE_REFUNDS_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /**
   * Creates a refund request after enforcing verified JWT actor and ownership checks.
   */
  async createRefund(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminFinanceRefundActorContext,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminFinanceRefundCreateDto, rawInput);
    const safeExitDate = this.assertCalendarDate(dto.exitDate, 'exitDate') ?? null;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchId = dto.branchId.toLowerCase();
        const memberId = dto.memberId.toLowerCase();
        const paymentId = dto.paymentId?.toLowerCase() ?? null;
        const securityDepositId = dto.securityDepositId?.toLowerCase() ?? null;
        const linkStatus = await this.repository.verifyLinks(manager, validLibraryId, branchId, memberId, paymentId, securityDepositId);
        if (linkStatus !== 'OK') {
          throw new AdminFinanceRefundsNotFoundException(
            linkStatus === 'PAYMENT_NOT_FOUND'
              ? 'Referenced payment not found'
              : linkStatus === 'DEPOSIT_NOT_FOUND'
                ? 'Referenced security deposit not found'
                : 'Member not found in branch',
          );
        }
        const created = await this.repository.createRefund(manager, {
          libraryId: validLibraryId,
          branchId,
          memberId,
          paymentId,
          securityDepositId,
          exitDate: safeExitDate,
          depositHeldMinor: dto.depositHeldMinor ?? 0,
          deductionAmountMinor: dto.deductionAmountMinor ?? 0,
          refundAmountMinor: dto.refundAmountMinor,
          currency: dto.currency ?? ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY,
          reason: dto.reason.trim(),
          paymentMethod: dto.paymentMethod?.trim() ?? null,
          processedBy: actorId,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId,
          actorId,
          actorRole,
          eventType: ADMIN_FINANCE_REFUNDS_EVENTS.CREATED,
          resourceId: created.id,
          requestId,
          oldValue: null,
          newValue: { status: created.status, refundAmountMinor: created.refundAmountMinor, currency: created.currency },
          payload: { libraryId: validLibraryId, branchId: created.branchId, memberId: created.memberId, status: created.status, refundAmountMinor: created.refundAmountMinor, currency: created.currency },
        });
        return { success: true, message: ADMIN_FINANCE_REFUNDS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /**
   * Transitions refund status under row lock; ignores client-spoofed processedBy and writes ledger/audit/outbox.
   */
  async updateStatus(
    libraryId: string | undefined,
    refundId: string,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminFinanceRefundActorContext,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(refundId, 'refundId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminFinanceRefundStatusDto, rawInput);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminFinanceRefundsNotFoundException();
        if ((ADMIN_FINANCE_REFUND_FINAL_STATUSES as readonly string[]).includes(existing.status)) {
          throw new AdminFinanceRefundsConflictException('Refund has already been finalized and cannot be transitioned again');
        }
        const updated = await this.repository.updateStatus(
          manager,
          validLibraryId,
          validId,
          { status: dto.status, processedBy: actorId, rejectionReason: dto.rejectionReason?.trim() ?? null, paymentMethod: dto.paymentMethod?.trim() ?? null },
          validBranchId,
        );
        if (!updated) throw new AdminFinanceRefundsConflictException('Refund has already been finalized and cannot be transitioned again');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId,
          actorId,
          actorRole,
          eventType: ADMIN_FINANCE_REFUNDS_EVENTS.STATUS_UPDATED,
          resourceId: updated.id,
          requestId,
          oldValue: { status: existing.status, paymentMethod: existing.payment_method },
          newValue: { status: updated.status, paymentMethod: updated.paymentMethod, rejectionReason: updated.rejectionReason },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, memberId: updated.memberId, previousStatus: existing.status, status: updated.status, refundAmountMinor: updated.refundAmountMinor, currency: updated.currency },
        });
        return { success: true, message: ADMIN_FINANCE_REFUNDS_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
