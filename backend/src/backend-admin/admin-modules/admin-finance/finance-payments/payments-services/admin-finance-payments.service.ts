// RESPONSIBILITY: Service orchestrating fee payments & reversals with verified actor auth, ledger sync, audit & outbox.
// FLOW: controllers -> AdminFinancePaymentsService -> DataSource | AdminFinancePaymentsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_FINANCE_PAYMENTS_DEFAULT_CURRENCY,
  ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION,
  ADMIN_FINANCE_PAYMENTS_EVENTS,
  ADMIN_FINANCE_PAYMENTS_MESSAGES,
  ADMIN_FINANCE_PAYMENTS_UUID_REGEX,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import { AdminFinancePaymentCreateDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments.dto.js';
import {
  AdminFinancePaymentsConflictException,
  AdminFinancePaymentsDatabaseUnavailableException,
  AdminFinancePaymentsNotFoundException,
  AdminFinancePaymentsTransactionFailedException,
  AdminFinancePaymentsUnauthorizedException,
  AdminFinancePaymentsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';
import { isValidPaymentCalendarDate } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';
import { AdminFinancePaymentsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';
import type { AdminFinancePaymentActorContext } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

function toAuditSummary(p: AdminFinancePaymentDomain): Record<string, unknown> {
  return { id: p.id, branchId: p.branchId, memberId: p.memberId, receiptNumber: p.receiptNumber, amountMinor: p.amountMinor, lateFeeMinor: p.lateFeeMinor, currency: p.currency, mode: p.mode, status: p.status };
}

@Injectable()
export class AdminFinancePaymentsService {
  private readonly logger = new Logger(AdminFinancePaymentsService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinancePaymentsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_FINANCE_PAYMENTS_UUID_REGEX.test(t)) {
      throw new AdminFinancePaymentsValidationException(`Valid ${field} UUID is required`, { [field]: [`Valid ${field} UUID is required`] }, [{ field, message: `${field} must be a valid UUID` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminFinancePaymentActorContext | string): { actorId: string; actorRole: string } {
    const rawId = typeof actor === 'string' ? actor : actor?.actorId;
    const actorId = rawId?.trim().toLowerCase();
    if (!actorId || !ADMIN_FINANCE_PAYMENTS_UUID_REGEX.test(actorId)) {
      throw new AdminFinancePaymentsUnauthorizedException('Verified actor identity is required');
    }
    const actorRole = typeof actor === 'string' ? 'ADMIN' : actor?.actorRole?.trim() || 'ADMIN';
    return { actorId, actorRole };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinancePaymentsDatabaseUnavailableException();
    return this.dataSource;
  }

  private rethrowMappedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = getPgErrorCode(err);
    const errName = err instanceof Error ? err.name : 'UnknownError';
    if (code === '23505') throw new AdminFinancePaymentsConflictException('Duplicate payment receipt conflict');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '22007' || code === '22008' || code === '23503') {
      throw new AdminFinancePaymentsValidationException('Invalid input value for payment operation');
    }
    this.logger.error(`PAYMENTS_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    throw new AdminFinancePaymentsTransactionFailedException();
  }

  private async writeAuditAndOutbox(
    manager: EntityManager,
    params: {
      libraryId: string;
      actorId: string;
      actorRole: string;
      operation: string;
      resourceId: string;
      requestId: string;
      oldValue: Record<string, unknown> | null;
      newValue: Record<string, unknown> | null;
    },
  ): Promise<void> {
    await this.repository.recordAuditLog(manager, params);
    await this.repository.recordOutboxEvent(manager, {
      eventType: params.operation,
      aggregateId: params.resourceId,
      payload: { schemaVersion: ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION, libraryId: params.libraryId, actorId: params.actorId, requestId: params.requestId, paymentId: params.resourceId, oldValue: params.oldValue, newValue: params.newValue },
    });
  }

  async listMemberOptions(libraryId?: string, branchId?: string, search?: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.listMemberOptions(ds.manager, validLibraryId, validBranchId, search?.trim() || undefined);
      return { success: true, message: ADMIN_FINANCE_PAYMENTS_MESSAGES.LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async listPayments(
    libraryId?: string,
    branchId?: string,
    status?: string,
    mode?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, validLibraryId, validBranchId, status?.trim() || undefined, mode?.trim() || undefined, safePage, safeLimit, search?.trim() || undefined);
      return { success: true, message: ADMIN_FINANCE_PAYMENTS_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async createPayment(
    libraryId: string | undefined,
    rawInput: unknown,
    trustedActor?: AdminFinancePaymentActorContext | string,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const verifiedActor = this.assertActor(trustedActor);
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinancePaymentsValidationException('Invalid payment payload');
    const dto = plainToInstance(AdminFinancePaymentCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      const validationErrors = errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' }));
      throw new AdminFinancePaymentsValidationException('Validation failed', fieldErrors, validationErrors);
    }
    if (!isValidPaymentCalendarDate(dto.paymentDate)) {
      throw new AdminFinancePaymentsValidationException('paymentDate must be a valid YYYY-MM-DD calendar date', { paymentDate: ['Invalid calendar date'] }, [{ field: 'paymentDate', message: 'Invalid calendar date' }]);
    }
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const tzRows = (await manager.query(
          `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text AS tenant_today
             FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
          [validLibraryId],
        )) as Array<{ tenant_today?: string | null }>;
        const tenantToday = tzRows?.[0]?.tenant_today ? String(tzRows[0].tenant_today).slice(0, 10) : new Date().toISOString().slice(0, 10);
        if (dto.paymentDate > tenantToday) {
          throw new AdminFinancePaymentsValidationException('paymentDate cannot be in the future', { paymentDate: ['Future payment date is not allowed'] }, [{ field: 'paymentDate', message: 'Future payment date is not allowed' }]);
        }
        const memberOk = await this.repository.memberExists(manager, validLibraryId, dto.branchId.toLowerCase(), dto.memberId.toLowerCase());
        if (!memberOk) throw new AdminFinancePaymentsNotFoundException('Member not found for this branch');
        const receivedByName = await this.repository.findActorDisplayName(manager, verifiedActor.actorId);
        const created = await this.repository.createPayment(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          memberId: dto.memberId.toLowerCase(),
          couponId: dto.couponId?.toLowerCase() ?? null,
          paymentDate: dto.paymentDate,
          amountMinor: dto.amountMinor,
          lateFeeMinor: dto.lateFeeMinor ?? 0,
          currency: dto.currency ?? ADMIN_FINANCE_PAYMENTS_DEFAULT_CURRENCY,
          mode: dto.mode,
          txnId: dto.txnId?.trim() || null,
          receivedBy: receivedByName,
          remark: dto.remark?.trim() || null,
        });
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_FINANCE_PAYMENTS_EVENTS.CREATED, resourceId: created.id, requestId, oldValue: null, newValue: toAuditSummary(created) });
        return { success: true, message: ADMIN_FINANCE_PAYMENTS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async listFinesAndWaivers(
    libraryId: string | undefined,
    branchId?: string,
    limit = 100,
  ): Promise<ApiSuccess<Array<{ id: string; memberId: string; memberName: string; smartId: string | null; branchName: string | null; fineType: string; amountMinor: string; waivedMinor: string; waiveReason: string | null; status: string; dueDate: string; paidAt: string | null }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listFinesAndWaivers(ds.manager, validLibraryId, validBranchId, limit);
      return { success: true, message: ADMIN_FINANCE_PAYMENTS_MESSAGES.FINES_WAIVERS_LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async reversePayment(
    libraryId: string | undefined,
    paymentId: string,
    branchId?: string,
    trustedActor?: AdminFinancePaymentActorContext | string,
  ): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(paymentId, 'paymentId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const verifiedActor = this.assertActor(trustedActor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.repository.reversePayment(manager, validLibraryId, validId, validBranchId);
        if (!updated) throw new AdminFinancePaymentsNotFoundException('Payment not found');
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_FINANCE_PAYMENTS_EVENTS.REVERSED, resourceId: updated.id, requestId, oldValue: { status: 'PAID', amountMinor: updated.amountMinor, lateFeeMinor: updated.lateFeeMinor }, newValue: toAuditSummary(updated) });
        return { success: true, message: ADMIN_FINANCE_PAYMENTS_MESSAGES.REVERSED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }
}
