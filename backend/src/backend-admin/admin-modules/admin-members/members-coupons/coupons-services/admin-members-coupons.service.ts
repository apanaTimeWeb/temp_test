// RESPONSIBILITY: Service orchestrating member coupon CRUD & validation.
// FLOW: AdminMembersCouponsCommandController | AdminMembersCouponsQueryController -> AdminMembersCouponsService -> DataSource | AdminMembersCouponsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { AdminMembersCouponCreateDto, AdminMembersCouponUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-dto/admin-members-coupons.dto.js';
import {
  AdminMembersCouponsConflictException,
  AdminMembersCouponsDatabaseUnavailableException,
  AdminMembersCouponsNotFoundException,
  AdminMembersCouponsTransactionFailedException,
  AdminMembersCouponsValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-exceptions/admin-members-coupons.exceptions.js';
import { AdminMembersCouponsRepository } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-members-coupons.service implementation.
 */
@Injectable()
export class AdminMembersCouponsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersCouponsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminMembersCouponsValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersCouponsDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listCoupons operation.
   * @returns Promise resolving to the operation result.
   */
  async listCoupons(
    libraryId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
    branchApplicability?: string,
  ): Promise<ApiSuccess<AdminMembersCouponDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(
        ds.manager,
        validLibraryId,
        status?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
        branchApplicability?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.MEMBERS_COUPONS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersCouponsTransactionFailedException();
    }
  }

  /**
   * @description Executes createCoupon operation.
   * @returns Promise resolving to the operation result.
   */
  async createCoupon(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersCouponsValidationException('Invalid coupon payload');
    const dto = plainToInstance(AdminMembersCouponCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersCouponsValidationException('Validation failed', fieldErrors);
    }
    if (dto.code.trim().length === 0) throw new AdminMembersCouponsValidationException('Coupon code must not be blank');
    const normalizedDiscountType = dto.discountType === 'PERCENTAGE' ? 'PERCENT' : dto.discountType;
    const rawValidUntil = dto.validUntil ?? dto.expiryDate;
    if (!rawValidUntil) throw new AdminMembersCouponsValidationException('validUntil or expiryDate is required');
    if (normalizedDiscountType === 'PERCENT' && dto.discountValue > 100) {
      throw new AdminMembersCouponsValidationException('Percentage discount cannot exceed 100');
    }

    const ds = this.assertDb();
    try {
      const created = await this.repository.createCoupon(ds.manager, {
        libraryId: validLibraryId,
        code: dto.code.trim().toUpperCase(),
        discountType: normalizedDiscountType,
        discountValue: dto.discountValue,
        currency: dto.currency ?? 'INR',
        maxUses: dto.maxUses ?? 100,
        validUntil: rawValidUntil.slice(0, 10),
        branchApplicability: dto.branchApplicability?.trim() ?? null,
      });
      return { success: true, message: 'ADMIN.MEMBERS_COUPON_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminMembersCouponsConflictException();
      throw new AdminMembersCouponsTransactionFailedException();
    }
  }

  /**
   * @description Executes updateCoupon operation.
   * @returns Promise resolving to the operation result.
   */
  async updateCoupon(libraryId: string | undefined, couponId: string, rawInput: unknown): Promise<ApiSuccess<AdminMembersCouponDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validCouponId = this.assertUuid(couponId, 'couponId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersCouponsValidationException('Invalid coupon update payload');
    const dto = plainToInstance(AdminMembersCouponUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersCouponsValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateCoupon(ds.manager, validLibraryId, validCouponId, {
        status: dto.status,
        maxUses: dto.maxUses,
        validUntil: dto.validUntil?.slice(0, 10),
      });
      if (!updated) throw new AdminMembersCouponsNotFoundException();
      return { success: true, message: 'ADMIN.MEMBERS_COUPON_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersCouponsTransactionFailedException();
    }
  }

  async deleteCoupon(libraryId: string | undefined, couponId: string): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validCouponId = this.assertUuid(couponId, 'couponId');
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeleteCoupon(ds.manager, validLibraryId, validCouponId);
      if (!deleted) throw new AdminMembersCouponsNotFoundException();
      return { success: true, message: 'ADMIN.MEMBERS_COUPON_DELETED', data: { deleted: true }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersCouponsTransactionFailedException();
    }
  }
}
