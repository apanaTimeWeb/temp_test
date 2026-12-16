// RESPONSIBILITY: Service orchestrating referral bonus tracking & voucher issuance.
// FLOW: AdminFinanceReferralsCommandController | AdminFinanceReferralsQueryController -> AdminFinanceReferralsService -> DataSource | AdminFinanceReferralsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminFinanceReferralCreateDto,
  AdminFinanceReferralVoucherCreateDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-dto/admin-finance-referrals.dto.js';
import {
  AdminFinanceReferralsConflictException,
  AdminFinanceReferralsDatabaseUnavailableException,
  AdminFinanceReferralsNotFoundException,
  AdminFinanceReferralsTransactionFailedException,
  AdminFinanceReferralsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';
import { AdminFinanceReferralsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-finance-referrals.service implementation.
 */
@Injectable()
export class AdminFinanceReferralsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceReferralsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminFinanceReferralsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceReferralsDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listReferrals operation.
   * @returns Promise resolving to the operation result.
   */
  async listReferrals(
    libraryId?: string,
    branchId?: string,
    page?: number,
    limit?: number,
    dateFrom?: string,
    dateTo?: string,
    search?: string,
  ): Promise<ApiSuccess<AdminFinanceReferralDomain[]>> {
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
        safePage,
        safeLimit,
        safeDateFrom,
        safeDateTo,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.FINANCE_REFERRALS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceReferralsTransactionFailedException();
    }
  }

  /**
   * @description Executes createReferral operation.
   * @returns Promise resolving to the operation result.
   */
  async createReferral(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminFinanceReferralDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceReferralsValidationException('Invalid referral payload');
    const dto = plainToInstance(AdminFinanceReferralCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceReferralsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const created = await this.repository.createReferral(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          referrerMemberId: dto.referrerMemberId.toLowerCase(),
          referredMemberNames: dto.referredMemberNames ?? [],
          bonusEarnedMinor: dto.bonusEarnedMinor,
          currency: dto.currency ?? 'INR',
        });
        if (!created) throw new AdminFinanceReferralsNotFoundException();
        return { success: true, message: 'ADMIN.FINANCE_REFERRAL_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceReferralsTransactionFailedException();
    }
  }

  async issueVoucher(
    libraryId: string | undefined,
    referralId: string,
    rawInput: unknown,
    branchId?: string,
    trustedActorId?: string,
  ): Promise<ApiSuccess<AdminFinanceReferralVoucherDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validReferralId = this.assertUuid(referralId, 'referralId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceReferralsValidationException('Invalid voucher payload');
    const dto = plainToInstance(AdminFinanceReferralVoucherCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceReferralsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const voucher = await this.repository.issueVoucher(
          manager,
          validLibraryId,
          validReferralId,
          {
            amountMinor: dto.amountMinor,
            mode: dto.mode ?? 'FEE_ADJUSTMENT',
            utrReference: dto.utrReference?.trim() ?? null,
            authorizedBy: validActorId ?? (dto.authorizedBy?.trim() || 'Admin'),
            notes: dto.notes?.trim() ?? null,
          },
          validBranchId,
        );
        if (!voucher) throw new AdminFinanceReferralsConflictException('Insufficient referral balance or referral not found');
        return { success: true, message: 'ADMIN.FINANCE_VOUCHER_ISSUED', data: voucher, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceReferralsTransactionFailedException();
    }
  }
}
