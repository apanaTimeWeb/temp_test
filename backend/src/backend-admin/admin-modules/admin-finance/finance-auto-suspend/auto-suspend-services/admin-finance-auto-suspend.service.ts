// RESPONSIBILITY: Service orchestrating auto-suspend policies & execution.
// FLOW: AdminFinanceAutoSuspendCommandController | AdminFinanceAutoSuspendQueryController -> AdminFinanceAutoSuspendService -> DataSource | AdminFinanceAutoSuspendRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { AdminFinanceAutoSuspendUpsertDto } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-dto/admin-finance-auto-suspend.dto.js';
import {
  AdminFinanceAutoSuspendDatabaseUnavailableException,
  AdminFinanceAutoSuspendNotFoundException,
  AdminFinanceAutoSuspendTransactionFailedException,
  AdminFinanceAutoSuspendValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-exceptions/admin-finance-auto-suspend.exceptions.js';
import { AdminFinanceAutoSuspendRepository } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-finance-auto-suspend.service implementation.
 */
@Injectable()
export class AdminFinanceAutoSuspendService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminFinanceAutoSuspendRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminFinanceAutoSuspendValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminFinanceAutoSuspendDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listRules operation.
   * @returns Promise resolving to the operation result.
   */
  async listRules(
    libraryId?: string,
    branchId?: string,
    page?: number,
    limit?: number,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, validLibraryId, validBranchId, safePage, safeLimit);
      return {
        success: true,
        message: 'ADMIN.AUTO_SUSPEND_RULES_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceAutoSuspendTransactionFailedException();
    }
  }

  /**
   * @description Executes upsertRule operation.
   * @returns Promise resolving to the operation result.
   */
  async upsertRule(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminFinanceAutoSuspendValidationException('Invalid auto-suspend payload');
    const dto = plainToInstance(AdminFinanceAutoSuspendUpsertDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminFinanceAutoSuspendValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const saved = await this.repository.upsertRule(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          enabled: dto.enabled ?? true,
          overdueGraceDays: dto.overdueGraceDays ?? dto.feeOverdueThresholdDays ?? 7,
          maxConsecutiveAbsentDays: dto.maxConsecutiveAbsentDays ?? dto.absenteeThresholdDays ?? 14,
          releaseSeatOnSuspend: dto.releaseSeatOnSuspend ?? dto.autoReleaseSeat ?? false,
        });
        if (!saved) throw new AdminFinanceAutoSuspendNotFoundException();
        return {
          success: true,
          message: 'ADMIN.AUTO_SUSPEND_RULE_UPDATED',
          data: {
            ...saved,
            absenteeThresholdDays: saved.maxConsecutiveAbsentDays,
            feeOverdueThresholdDays: saved.overdueGraceDays,
            autoReleaseSeat: saved.releaseSeatOnSuspend,
          } as typeof saved,
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceAutoSuspendTransactionFailedException();
    }
  }

  async executeRun(libraryId: string | undefined, branchId: string): Promise<ApiSuccess<{ suspendedCount: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.assertUuid(branchId, 'branchId');
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const suspendedCount = await this.repository.executeAutoSuspend(manager, validLibraryId, validBranchId);
        return { success: true, message: 'ADMIN.AUTO_SUSPEND_EXECUTED', data: { suspendedCount }, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceAutoSuspendTransactionFailedException();
    }
  }

  /**
   * @description Lists suspended members scoped to auto-suspend workflow.
   */
  async listSuspendedMembers(
    libraryId?: string,
    branchId?: string,
    page?: number,
    limit?: number,
  ): Promise<ApiSuccess<unknown[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({
      ...(page !== undefined ? { page } : {}),
      limit: limit ?? 50,
    });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listSuspendedMembers(
        ds.manager,
        validLibraryId,
        validBranchId,
        safePage,
        safeLimit,
      );
      return {
        success: true,
        message: 'ADMIN.AUTO_SUSPEND_MEMBERS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceAutoSuspendTransactionFailedException();
    }
  }

  /**
   * @description Restores a suspended member back to ACTIVE status.
   */
  async restoreMember(
    libraryId: string | undefined,
    memberId: string,
    branchId?: string,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const restored = await this.repository.restoreSuspendedMember(
          manager,
          validLibraryId,
          validMemberId,
          validBranchId,
        );
        if (!restored) throw new AdminFinanceAutoSuspendNotFoundException();
        return {
          success: true,
          message: 'ADMIN.AUTO_SUSPEND_MEMBER_RESTORED',
          data: restored,
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminFinanceAutoSuspendTransactionFailedException();
    }
  }
}
