// RESPONSIBILITY: Service orchestrating member refund requests and disbursements.
// FLOW: AdminFinanceRefundsCommandController | AdminFinanceRefundsQueryController -> AdminFinanceRefundsService -> DataSource | AdminFinanceRefundsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { AdminFinanceRefundCreateDto, AdminFinanceRefundStatusDto } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-dto/admin-finance-refunds.dto.js';
import {
  AdminFinanceRefundsDatabaseUnavailableException,
  AdminFinanceRefundsNotFoundException,
  AdminFinanceRefundsTransactionFailedException,
  AdminFinanceRefundsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-exceptions/admin-finance-refunds.exceptions.js';
import { AdminFinanceRefundsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-finance-refunds.service implementation.
 */
@Injectable()
export class AdminFinanceRefundsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceRefundsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminFinanceRefundsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceRefundsDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listRefunds operation.
   * @returns Promise resolving to the operation result.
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
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const safeDateFrom = dateFrom?.trim() && /^\d{4}-\d{2}-\d{2}/.test(dateFrom.trim()) ? dateFrom.trim().slice(0, 10) : undefined;
    const safeDateTo = dateTo?.trim() && /^\d{4}-\d{2}-\d{2}/.test(dateTo.trim()) ? dateTo.trim().slice(0, 10) : undefined;
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
        safeDateFrom,
        safeDateTo,
      );
      return {
        success: true,
        message: 'ADMIN.FINANCE_REFUNDS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceRefundsTransactionFailedException();
    }
  }

  /**
   * @description Executes createRefund operation.
   * @returns Promise resolving to the operation result.
   */
  async createRefund(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceRefundsValidationException('Invalid refund payload');
    const dto = plainToInstance(AdminFinanceRefundCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceRefundsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const created = await this.repository.createRefund(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          memberId: dto.memberId.toLowerCase(),
          paymentId: dto.paymentId?.toLowerCase() ?? null,
          securityDepositId: dto.securityDepositId?.toLowerCase() ?? null,
          exitDate: dto.exitDate?.slice(0, 10) ?? null,
          depositHeldMinor: dto.depositHeldMinor ?? 0,
          deductionAmountMinor: dto.deductionAmountMinor ?? 0,
          refundAmountMinor: dto.refundAmountMinor,
          currency: dto.currency ?? 'INR',
          reason: dto.reason.trim(),
          paymentMethod: dto.paymentMethod?.trim() ?? null,
        });
        if (!created) throw new AdminFinanceRefundsNotFoundException();
        return { success: true, message: 'ADMIN.FINANCE_REFUND_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceRefundsTransactionFailedException();
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    refundId: string,
    rawInput: unknown,
    branchId?: string,
    trustedActorId?: string,
  ): Promise<ApiSuccess<AdminFinanceRefundDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(refundId, 'refundId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceRefundsValidationException('Invalid refund status payload');
    const dto = plainToInstance(AdminFinanceRefundStatusDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceRefundsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.repository.updateStatus(
          manager,
          validLibraryId,
          validId,
          {
            status: dto.status,
            processedBy: validActorId ?? dto.processedBy?.trim() ?? null,
            rejectionReason: dto.rejectionReason?.trim() ?? null,
            paymentMethod: dto.paymentMethod?.trim() ?? null,
          },
          validBranchId,
        );
        if (!updated) throw new AdminFinanceRefundsNotFoundException();
        return { success: true, message: 'ADMIN.FINANCE_REFUND_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceRefundsTransactionFailedException();
    }
  }
}
