// RESPONSIBILITY: Service orchestrating security deposits collection & settlement.
// FLOW: AdminFinanceSecurityDepositsCommandController | AdminFinanceSecurityDepositsQueryController -> AdminFinanceSecurityDepositsService -> DataSource | AdminFinanceSecurityDepositsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminFinanceSecurityDepositCreateDto,
  AdminFinanceSecurityDepositSettleDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-dto/admin-finance-security-deposits.dto.js';
import {
  AdminFinanceDepositsDatabaseUnavailableException,
  AdminFinanceDepositsNotFoundException,
  AdminFinanceDepositsTransactionFailedException,
  AdminFinanceDepositsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-exceptions/admin-finance-security-deposits.exceptions.js';
import { AdminFinanceSecurityDepositsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-finance-security-deposits.service implementation.
 */
@Injectable()
export class AdminFinanceSecurityDepositsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceSecurityDepositsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminFinanceDepositsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceDepositsDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listDeposits operation.
   * @returns Promise resolving to the operation result.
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
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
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
        dateFrom?.trim() ? dateFrom.trim().slice(0, 10) : undefined,
        dateTo?.trim() ? dateTo.trim().slice(0, 10) : undefined,
      );
      return {
        success: true,
        message: 'ADMIN.FINANCE_DEPOSITS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceDepositsTransactionFailedException();
    }
  }

  /**
   * @description Executes createDeposit operation.
   * @returns Promise resolving to the operation result.
   */
  async createDeposit(libraryId: string | undefined, rawInput: unknown, trustedActorId?: string): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceDepositsValidationException('Invalid deposit payload');
    const dto = plainToInstance(AdminFinanceSecurityDepositCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceDepositsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const ok = await this.repository.memberExists(manager, validLibraryId, dto.branchId.toLowerCase(), dto.memberId.toLowerCase());
        if (!ok) throw new AdminFinanceDepositsNotFoundException();
        const created = await this.repository.createDeposit(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          memberId: dto.memberId.toLowerCase(),
          depositAmountMinor: dto.depositAmountMinor,
          currency: dto.currency ?? 'INR',
          collectedBy: validActorId ?? dto.collectedBy.trim(),
          collectedDate: dto.collectedDate.slice(0, 10),
          seatCode: dto.seatCode?.trim() ?? null,
        });
        return { success: true, message: 'ADMIN.FINANCE_DEPOSIT_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceDepositsTransactionFailedException();
    }
  }

  /**
   * @description Executes settleDeposit operation.
   * @returns Promise resolving to the operation result.
   */
  async settleDeposit(libraryId: string | undefined, depositId: string, rawInput: unknown, branchId?: string): Promise<ApiSuccess<AdminFinanceSecurityDepositDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(depositId, 'depositId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceDepositsValidationException('Invalid settle payload');
    const dto = plainToInstance(AdminFinanceSecurityDepositSettleDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceDepositsValidationException('Validation failed');
    const resolvedStatus = dto.status ?? dto.action;
    if (!resolvedStatus) throw new AdminFinanceDepositsValidationException('status or action is required');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.repository.settleDeposit(
          manager,
          validLibraryId,
          validId,
          {
            status: resolvedStatus,
            deductionAmountMinor: dto.deductionAmountMinor ?? dto.deductedAmountMinor ?? 0,
            deductionReason: dto.deductionReason?.trim() ?? null,
            refundedDate: resolvedStatus === 'HELD' ? null : (dto.refundedDate?.slice(0, 10) ?? null),
          },
          validBranchId,
        );
        if (!updated) throw new AdminFinanceDepositsNotFoundException();
        return { success: true, message: 'ADMIN.FINANCE_DEPOSIT_SETTLED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceDepositsTransactionFailedException();
    }
  }
}
