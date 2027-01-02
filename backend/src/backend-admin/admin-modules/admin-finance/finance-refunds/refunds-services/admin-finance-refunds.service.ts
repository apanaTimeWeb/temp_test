// RESPONSIBILITY: Service orchestrating member refund listing, creation, status transitions, ledger, audit, and outbox.
// FLOW: controllers -> AdminFinanceRefundsService -> AdminFinanceRefundsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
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
  private readonly logger = new Logger(AdminFinanceRefundsService.name);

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
    const errName = err instanceof Error ? err.name : typeof err;
    this.logger.error(`REFUNDS_DB_ERROR name=${errName} pgCode=${code || 'none'}`);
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
        if (paymentId && securityDepositId) {
          throw new AdminFinanceRefundsValidationException('Refund cannot link both a payment and a security deposit at the same time');
        }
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
        // Derive authoritative currency & refundable bounds from locked PostgreSQL rows (never trust client amounts/currency).
        let authoritativeDepositHeldMinor = dto.depositHeldMinor ?? 0;
        let authoritativeDeductionMinor = dto.deductionAmountMinor ?? 0;
        let authoritativeCurrency = (dto.currency ?? ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY).toUpperCase();
        let lockedDepositCurrency: string | null = null;
        if (securityDepositId) {
          const depRows = (await manager.query(
            `SELECT deposit_amount_minor::text AS deposit_amount_minor, COALESCE(deduction_amount_minor, 0)::text AS deduction_amount_minor, currency
               FROM public.admin_security_deposits
              WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
                AND id = $4::uuid AND status::text = 'HELD' AND deleted_at IS NULL
              FOR UPDATE`,
            [validLibraryId, branchId, memberId, securityDepositId],
          )) as Array<{ deposit_amount_minor: string; deduction_amount_minor: string; currency: string }>;
          const dep = depRows[0];
          if (!dep) throw new AdminFinanceRefundsNotFoundException('Referenced security deposit not found');
          const dupRows = (await manager.query(
            `SELECT id::text AS id FROM public.admin_refunds
              WHERE library_id = $1::uuid AND security_deposit_id = $2::uuid
                AND status::text IN ('PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED')
                AND deleted_at IS NULL LIMIT 1`,
            [validLibraryId, securityDepositId],
          )) as Array<{ id: string }>;
          if (dupRows.length > 0) {
            throw new AdminFinanceRefundsValidationException('An active or completed refund already exists for this security deposit');
          }
          const heldBig = BigInt(dep.deposit_amount_minor);
          const alreadyDeductBig = BigInt(dep.deduction_amount_minor);
          const reqDeductBig = BigInt(dto.deductionAmountMinor ?? 0);
          if (reqDeductBig < alreadyDeductBig) {
            throw new AdminFinanceRefundsValidationException('Deduction cannot be lower than already-posted deposit deduction');
          }
          if (dto.currency && dto.currency.toUpperCase() !== dep.currency.toUpperCase()) {
            throw new AdminFinanceRefundsValidationException('Refund currency must match security deposit currency');
          }
          const effDeductBig = reqDeductBig > alreadyDeductBig ? reqDeductBig : alreadyDeductBig;
          if (effDeductBig + BigInt(dto.refundAmountMinor) > heldBig) {
            throw new AdminFinanceRefundsValidationException('Refund amount plus deduction exceeds held security deposit');
          }
          const memberDueRows = (await manager.query(
            `SELECT COALESCE(m.due_fee_minor, 0)::text AS due_fee_minor,
                    (SELECT COALESCE(SUM(GREATEST(0, f.amount_minor - COALESCE(f.paid_minor, 0) - COALESCE(f.waived_minor, 0))), 0)::text
                       FROM public.manager_fines f
                      WHERE f.library_id = $1::uuid AND f.branch_id = $2::uuid AND f.member_id = $3::uuid
                        AND UPPER(COALESCE(f.currency, $4)) = $4
                        AND f.status::text IN ('PENDING', 'PARTIAL') AND f.deleted_at IS NULL) AS pending_fines_minor
               FROM public.admin_members m
              WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL`,
            [validLibraryId, branchId, memberId, dep.currency.toUpperCase()],
          )) as Array<{ due_fee_minor?: string | null; pending_fines_minor?: string | null }>;
          const unpaidDuesBig = BigInt(memberDueRows[0]?.due_fee_minor ?? '0') + BigInt(memberDueRows[0]?.pending_fines_minor ?? '0');
          if (unpaidDuesBig > effDeductBig) {
            throw new AdminFinanceRefundsValidationException('Member has unpaid dues or fines; deduct outstanding dues before refunding security deposit');
          }
          authoritativeDepositHeldMinor = Number(heldBig);
          authoritativeDeductionMinor = Number(effDeductBig);
          lockedDepositCurrency = dep.currency.toUpperCase();
          authoritativeCurrency = lockedDepositCurrency;
        }
        if (paymentId) {
          const payRows = (await manager.query(
            `SELECT (amount_minor + COALESCE(late_fee_minor, 0))::text AS total_paid_minor, currency
               FROM public.admin_payments
              WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
                AND id = $4::uuid AND status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED') AND deleted_at IS NULL
              FOR UPDATE`,
            [validLibraryId, branchId, memberId, paymentId],
          )) as Array<{ total_paid_minor: string; currency: string }>;
          const pay = payRows[0];
          if (!pay) throw new AdminFinanceRefundsNotFoundException('Referenced payment not found');
          const payCurrency = pay.currency.toUpperCase();
          if (lockedDepositCurrency && payCurrency !== lockedDepositCurrency) {
            throw new AdminFinanceRefundsValidationException('Payment currency must match security deposit currency');
          }
          if (dto.currency && dto.currency.toUpperCase() !== payCurrency) {
            throw new AdminFinanceRefundsValidationException('Refund currency must match payment currency');
          }
          const priorRefRows = (await manager.query(
            `SELECT COALESCE(SUM(refund_amount_minor), 0)::text AS refunded_minor
               FROM public.admin_refunds
              WHERE library_id = $1::uuid AND payment_id = $2::uuid
                AND status::text IN ('PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED')
                AND deleted_at IS NULL`,
            [validLibraryId, paymentId],
          )) as Array<{ refunded_minor: string }>;
          const totalPaidBig = BigInt(pay.total_paid_minor);
          const alreadyRefBig = BigInt(priorRefRows[0]?.refunded_minor ?? '0');
          if (alreadyRefBig + BigInt(dto.refundAmountMinor) > totalPaidBig) {
            throw new AdminFinanceRefundsValidationException('Cumulative refund exceeds payment total paid amount');
          }
          authoritativeCurrency = payCurrency;
        }
        if (!paymentId && !securityDepositId) {
          // FIN-01: Standalone refunds fail closed on missing member, scope both subqueries by m.currency, and avoid double-subtracting refunds linked to already-REFUNDED payments.
          const mBound = await this.repository.getStandaloneRefundMemberBounds(manager, validLibraryId, branchId, memberId);
          if (!mBound) {
            throw new AdminFinanceRefundsNotFoundException('Member not found in branch');
          }
          const memberCurrency = (mBound.currency ?? ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY).trim().toUpperCase();
          if (dto.currency && dto.currency.trim().toUpperCase() !== memberCurrency) {
            throw new AdminFinanceRefundsValidationException(`Refund currency must match member currency (${memberCurrency})`);
          }
          const totalPaidBig = BigInt(mBound.total_paid_minor ?? '0');
          const totalRefBig = BigInt(mBound.total_refunded_minor ?? '0');
          const remainingBig = totalPaidBig > totalRefBig ? totalPaidBig - totalRefBig : 0n;
          if (BigInt(dto.refundAmountMinor) > remainingBig) {
            throw new AdminFinanceRefundsValidationException('Standalone refund exceeds member cumulative unrefunded paid amount; link a payment or security deposit');
          }
          authoritativeCurrency = memberCurrency;
        }
        const created = await this.repository.createRefund(manager, {
          libraryId: validLibraryId,
          branchId,
          memberId,
          paymentId,
          securityDepositId,
          exitDate: safeExitDate,
          depositHeldMinor: authoritativeDepositHeldMinor,
          deductionAmountMinor: authoritativeDeductionMinor,
          refundAmountMinor: dto.refundAmountMinor,
          currency: authoritativeCurrency,
          reason: dto.reason.trim(),
          paymentMethod: dto.paymentMethod?.trim() ?? null,
          processedBy: actorId,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_FINANCE_REFUNDS_EVENTS.CREATED, resourceId: created.id, requestId,
          oldValue: null,
          newValue: { branchId: created.branchId, memberId: created.memberId, paymentId: created.paymentId, securityDepositId: created.securityDepositId, status: created.status, refundAmountMinor: created.refundAmountMinor, currency: created.currency, reason: created.reason },
          payload: { eventName: ADMIN_FINANCE_REFUNDS_EVENTS.CREATED, eventVersion: 1, tenantScope: { libraryId: validLibraryId, branchId: created.branchId }, aggregateId: created.id, correlationId: requestId, occurredAt: new Date().toISOString(), actorId, libraryId: validLibraryId, branchId: created.branchId, memberId: created.memberId, status: created.status, refundAmountMinor: created.refundAmountMinor, currency: created.currency },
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
        const allowedNext: Readonly<Record<string, readonly string[]>> = { PENDING: ['APPROVED', 'REJECTED'], REQUESTED: ['APPROVED', 'REJECTED'], APPROVED: ['PROCESSED', 'DISBURSED', 'REJECTED'] };
        if (!(allowedNext[String(existing.status).toUpperCase()] ?? []).includes(String(dto.status).toUpperCase())) throw new AdminFinanceRefundsConflictException(`Invalid refund status transition from ${existing.status} to ${dto.status}`);
        if (['APPROVED', 'PROCESSED', 'DISBURSED'].includes(dto.status) && ['PENDING', 'REQUESTED'].includes(existing.status)) {
          const creatorAuditRows = (await manager.query(
            `SELECT actor_id::text AS actor_id
               FROM public.audit_logs
              WHERE library_id = $1::uuid AND resource_type = 'admin_refund'
                AND resource_id = $2 AND operation = $3
              ORDER BY occurred_at ASC LIMIT 1`,
            [validLibraryId, existing.id, ADMIN_FINANCE_REFUNDS_EVENTS.CREATED],
          )) as Array<{ actor_id?: string | null }>;
          const creatorId = creatorAuditRows[0]?.actor_id?.toLowerCase();
          if (creatorId === actorId || existing.processed_by?.toLowerCase() === actorId) {
            throw new AdminFinanceRefundsConflictException('Creator cannot self-approve their own refund request');
          }
        }
        const transactionUtr = dto.transactionUtr?.trim() || null;
        const beneficiaryAccount = dto.beneficiaryAccount?.trim() || null;
        const receiptNumber = dto.receiptNumber?.trim() || null;
        const notes = dto.notes?.trim() || null;
        const updated = await this.repository.updateStatus(
          manager, validLibraryId, validId,
          { status: dto.status, processedBy: actorId, rejectionReason: dto.rejectionReason?.trim() ?? null, paymentMethod: dto.paymentMethod?.trim() ?? null, transactionUtr, beneficiaryAccount, receiptNumber, notes },
          validBranchId,
        );
        if (!updated) throw new AdminFinanceRefundsConflictException('Refund has already been finalized and cannot be transitioned again');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_FINANCE_REFUNDS_EVENTS.STATUS_UPDATED, resourceId: updated.id, requestId,
          oldValue: { status: existing.status, paymentMethod: existing.payment_method, refundAmountMinor: existing.refund_amount_minor, currency: existing.currency, branchId: existing.branch_id, memberId: existing.member_id, rejectionReason: existing.rejection_reason ?? null },
          newValue: { status: updated.status, paymentMethod: updated.paymentMethod, refundAmountMinor: updated.refundAmountMinor, currency: updated.currency, branchId: updated.branchId, memberId: updated.memberId, rejectionReason: updated.rejectionReason, transactionUtr, beneficiaryAccount, receiptNumber, notes },
          payload: { eventName: ADMIN_FINANCE_REFUNDS_EVENTS.STATUS_UPDATED, eventVersion: 1, tenantScope: { libraryId: validLibraryId, branchId: updated.branchId }, aggregateId: updated.id, correlationId: requestId, occurredAt: new Date().toISOString(), libraryId: validLibraryId, branchId: updated.branchId, memberId: updated.memberId, previousStatus: existing.status, status: updated.status, refundAmountMinor: updated.refundAmountMinor, currency: updated.currency, transactionUtr, receiptNumber, actorId },
        });
        return { success: true, message: ADMIN_FINANCE_REFUNDS_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
