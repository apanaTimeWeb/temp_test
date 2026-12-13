// RESPONSIBILITY: Service orchestrating fee payments & reversals.
// FLOW: AdminFinancePaymentsCommandController | AdminFinancePaymentsQueryController -> AdminFinancePaymentsService -> DataSource | AdminFinancePaymentsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { AdminFinancePaymentCreateDto } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments.dto.js';
import {
  AdminFinancePaymentsConflictException,
  AdminFinancePaymentsDatabaseUnavailableException,
  AdminFinancePaymentsNotFoundException,
  AdminFinancePaymentsTransactionFailedException,
  AdminFinancePaymentsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';
import { AdminFinancePaymentsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-finance-payments.service implementation.
 */
@Injectable()
export class AdminFinancePaymentsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinancePaymentsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminFinancePaymentsValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinancePaymentsDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listPayments operation.
   * @returns Promise resolving to the operation result.
   */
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
      const { items, total } = await this.repository.listByLibraryId(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        mode?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.FINANCE_PAYMENTS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinancePaymentsTransactionFailedException();
    }
  }

  /**
   * @description Executes createPayment operation.
   * @returns Promise resolving to the operation result.
   */
  async createPayment(libraryId: string | undefined, rawInput: unknown, trustedActorId?: string): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinancePaymentsValidationException('Invalid payment payload');
    const dto = plainToInstance(AdminFinancePaymentCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminFinancePaymentsValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const memberOk = await this.repository.memberExists(manager, validLibraryId, dto.branchId.toLowerCase(), dto.memberId.toLowerCase());
        if (!memberOk) throw new AdminFinancePaymentsNotFoundException();
        const created = await this.repository.createPayment(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          memberId: dto.memberId.toLowerCase(),
          couponId: dto.couponId?.toLowerCase() ?? null,
          paymentDate: dto.paymentDate.slice(0, 10),
          amountMinor: dto.amountMinor,
          lateFeeMinor: dto.lateFeeMinor ?? 0,
          currency: dto.currency ?? 'INR',
          mode: dto.mode,
          txnId: dto.txnId?.trim() ?? null,
          receivedBy: validActorId ?? dto.receivedBy?.trim() ?? null,
          remark: dto.remark?.trim() ?? null,
        });
        return { success: true, message: 'ADMIN.FINANCE_PAYMENT_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminFinancePaymentsConflictException();
      throw new AdminFinancePaymentsTransactionFailedException();
    }
  }

  /**
   * @description Executes reversePayment operation.
   * @returns Promise resolving to the operation result.
   */
  async reversePayment(libraryId: string | undefined, paymentId: string, branchId?: string): Promise<ApiSuccess<AdminFinancePaymentDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(paymentId, 'paymentId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.repository.reversePayment(manager, validLibraryId, validId, validBranchId);
        if (!updated) throw new AdminFinancePaymentsNotFoundException();
        return { success: true, message: 'ADMIN.FINANCE_PAYMENT_REVERSED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinancePaymentsTransactionFailedException();
    }
  }
}
