// RESPONSIBILITY: Service orchestrating membership plans CRUD & validation.
// FLOW: AdminMembersPlansCommandController | AdminMembersPlansQueryController -> AdminMembersPlansService -> DataSource | AdminMembersPlansRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminMembersPlanCreateDto,
  AdminMembersPlanUpdateDto,
  AdminMembersPricingRulesUpsertDto,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import {
  AdminMembersPlansConflictException,
  AdminMembersPlansDatabaseUnavailableException,
  AdminMembersPlansNotFoundException,
  AdminMembersPlansTransactionFailedException,
  AdminMembersPlansValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-exceptions/admin-members-plans.exceptions.js';
import { AdminMembersPlansRepository } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersPlanDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-members-plans.service implementation.
 */
@Injectable()
export class AdminMembersPlansService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersPlansRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminMembersPlansValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersPlansDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listPlans operation.
   * @returns Promise resolving to the operation result.
   */
  async listPlans(
    libraryId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminMembersPlanDomain[]>> {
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
      );
      return {
        success: true,
        message: 'ADMIN.MEMBERS_PLANS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersPlansTransactionFailedException();
    }
  }

  /**
   * @description Executes createPlan operation.
   * @returns Promise resolving to the operation result.
   */
  async createPlan(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersPlansValidationException('Invalid plan payload');
    const dto = plainToInstance(AdminMembersPlanCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersPlansValidationException('Validation failed', fieldErrors);
    }
    if (dto.name.trim().length === 0 || dto.durationLabel.trim().length === 0) {
      throw new AdminMembersPlansValidationException('Plan name and durationLabel must not be blank');
    }

    const ds = this.assertDb();
    try {
      const created = await this.repository.createPlan(ds.manager, {
        libraryId: validLibraryId,
        name: dto.name.trim(),
        priceMinor: dto.priceMinor,
        currency: dto.currency ?? 'INR',
        durationLabel: dto.durationLabel.trim(),
        durationDays: dto.durationDays,
        features: dto.features ?? [],
        shiftRatesMinor: dto.shiftRatesMinor ?? null,
        multiShiftDiscount: dto.multiShiftDiscount?.trim() ?? null,
        branchApplicability: dto.branchApplicability?.trim() ?? 'ALL',
      });
      return { success: true, message: 'ADMIN.MEMBERS_PLAN_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminMembersPlansConflictException();
      throw new AdminMembersPlansTransactionFailedException();
    }
  }

  /**
   * @description Executes updatePlan operation.
   * @returns Promise resolving to the operation result.
   */
  async updatePlan(libraryId: string | undefined, planId: string, rawInput: unknown): Promise<ApiSuccess<AdminMembersPlanDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validPlanId = this.assertUuid(planId, 'planId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersPlansValidationException('Invalid plan update payload');
    const dto = plainToInstance(AdminMembersPlanUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersPlansValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updatePlan(ds.manager, validLibraryId, validPlanId, {
        name: dto.name?.trim(),
        priceMinor: dto.priceMinor,
        durationLabel: dto.durationLabel?.trim(),
        durationDays: dto.durationDays,
        features: dto.features,
        shiftRatesMinor: dto.shiftRatesMinor,
        multiShiftDiscount: dto.multiShiftDiscount?.trim(),
        branchApplicability: dto.branchApplicability?.trim(),
        status: dto.status,
      });
      if (!updated) throw new AdminMembersPlansNotFoundException();
      return { success: true, message: 'ADMIN.MEMBERS_PLAN_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminMembersPlansConflictException();
      throw new AdminMembersPlansTransactionFailedException();
    }
  }

  async deletePlan(libraryId: string | undefined, planId: string): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validPlanId = this.assertUuid(planId, 'planId');
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeletePlan(ds.manager, validLibraryId, validPlanId);
      if (!deleted) throw new AdminMembersPlansNotFoundException();
      return { success: true, message: 'ADMIN.MEMBERS_PLAN_DELETED', data: { deleted: true }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersPlansTransactionFailedException();
    }
  }

  async getPricingRules(libraryId?: string): Promise<ApiSuccess<AdminMembersPricingRulesDomain | null>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const config = await this.repository.getPricingRules(ds.manager, validLibraryId);
      return { success: true, message: 'ADMIN.MEMBERS_PRICING_RULES_RETRIEVED', data: config, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersPlansTransactionFailedException();
    }
  }

  async upsertPricingRules(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminMembersPricingRulesDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersPlansValidationException('Invalid pricing rules payload');
    const dto = plainToInstance(AdminMembersPricingRulesUpsertDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersPlansValidationException('Validation failed', fieldErrors);
    }
    const ds = this.assertDb();
    try {
      const saved = await this.repository.upsertPricingRules(ds.manager, validLibraryId, {
        shifts: dto.shifts,
        durationTiers: dto.durationTiers,
        lockerMonthlyFee: dto.lockerMonthlyFee,
        reservedSeatMonthlyFee: dto.reservedSeatMonthlyFee,
        multiShiftDiscountPercent: dto.multiShiftDiscountPercent,
        defaultRegistrationFee: dto.defaultRegistrationFee,
        defaultSecurityDeposit: dto.defaultSecurityDeposit,
      });
      return { success: true, message: 'ADMIN.MEMBERS_PRICING_RULES_SAVED', data: saved, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersPlansTransactionFailedException();
    }
  }
}
