// RESPONSIBILITY: Service orchestrating daily cash settlement submission & audit approval.
// FLOW: AdminAccountingDailySettlementCommandController | AdminAccountingDailySettlementQueryController -> AdminAccountingDailySettlementService -> DataSource | AdminAccountingDailySettlementRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  AdminAccountingDailySettlementCreateDto,
  AdminAccountingDailySettlementListQueryDto,
  AdminAccountingDailySettlementVerifyDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement.dto.js';
import {
  AdminAccountingSettlementConflictException,
  AdminAccountingSettlementDatabaseUnavailableException,
  AdminAccountingSettlementNotFoundException,
  AdminAccountingSettlementTransactionFailedException,
  AdminAccountingSettlementValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-exceptions/admin-accounting-daily-settlement.exceptions.js';
import { AdminAccountingDailySettlementRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-accounting-daily-settlement.service implementation.
 */
@Injectable()
export class AdminAccountingDailySettlementService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAccountingDailySettlementRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminAccountingSettlementValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminAccountingSettlementDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Lists daily settlements for a tenant/branch with pagination and filters.
   * @returns Promise resolving to paginated ApiSuccess payload.
   */
  async listSettlements(
    libraryId?: string,
    branchId?: string,
    rawQuery?: AdminAccountingDailySettlementListQueryDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const page = rawQuery?.page && Number.isSafeInteger(Number(rawQuery.page)) && Number(rawQuery.page) >= 1 ? Number(rawQuery.page) : 1;
    const limitRaw = rawQuery?.limit && Number.isSafeInteger(Number(rawQuery.limit)) ? Number(rawQuery.limit) : 50;
    const limit = Math.min(100, Math.max(1, limitRaw));
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, validLibraryId, validBranchId, {
        page,
        limit,
        status: rawQuery?.status,
        startDate: rawQuery?.startDate?.slice(0, 10),
        endDate: rawQuery?.endDate?.slice(0, 10),
        search: rawQuery?.search?.trim() || undefined,
      });
      return {
        success: true,
        message: 'ADMIN.DAILY_SETTLEMENTS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingSettlementTransactionFailedException();
    }
  }

  /**
   * @description Executes createSettlement operation.
   * @returns Promise resolving to the operation result.
   */
  async createSettlement(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingSettlementValidationException('Invalid settlement payload');
    const dto = plainToInstance(AdminAccountingDailySettlementCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingSettlementValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const created = await this.repository.createSettlement(ds.manager, {
        libraryId: validLibraryId,
        branchId: dto.branchId.toLowerCase(),
        settlementDate: dto.settlementDate.slice(0, 10),
        shiftName: dto.shiftName.trim(),
        managerId: dto.managerId.toLowerCase(),
        managerName: dto.managerName?.trim() ?? null,
        openingCashMinor: dto.openingCashMinor,
        cashCollectedMinor: dto.cashCollectedMinor,
        upiCollectedMinor: dto.upiCollectedMinor,
        expensesPaidMinor: dto.expensesPaidMinor,
        actualHandoverCashMinor: dto.actualHandoverCashMinor,
        currency: dto.currency ?? 'INR',
        bankDepositSlipUrl: dto.bankDepositSlipUrl?.trim() ?? null,
        bankReferenceNumber: dto.bankReferenceNumber?.trim() ?? null,
        managerNotes: dto.managerNotes?.trim() ?? null,
      });
      return { success: true, message: 'ADMIN.DAILY_SETTLEMENT_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminAccountingSettlementConflictException();
      throw new AdminAccountingSettlementTransactionFailedException();
    }
  }

  async getKpis(
    libraryId?: string,
    branchId?: string,
  ): Promise<
    ApiSuccess<{
      totalSettlements: number;
      pendingApprovalCount: number;
      approvedCount: number;
      discrepancyCount: number;
      totalCashCollectedMinor: string;
      totalUpiCollectedMinor: string;
      totalDifferenceMinor: string;
      currency: string;
    }>
  > {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const kpis = await this.repository.getKpis(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.DAILY_SETTLEMENTS_KPIS', data: kpis, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingSettlementTransactionFailedException();
    }
  }

  /**
   * @description Executes getSettlementById operation.
   * @returns Promise resolving to the operation result.
   */
  async getSettlementById(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'settlementId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.repository.getById(ds.manager, validLibraryId, validId, validBranchId);
      if (!item) throw new AdminAccountingSettlementNotFoundException();
      return { success: true, message: 'ADMIN.DAILY_SETTLEMENT_RETRIEVED', data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingSettlementTransactionFailedException();
    }
  }

  async verifySettlement(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    trustedActorId?: string,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'settlementId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminAccountingSettlementValidationException('Invalid verification payload');
    const dto = plainToInstance(AdminAccountingDailySettlementVerifyDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminAccountingSettlementValidationException('Validation failed');

    const resolvedStatus = dto.status;
    if (!resolvedStatus) throw new AdminAccountingSettlementValidationException('status is required');

    const ds = this.assertDb();
    try {
      const executeVerify = async (manager: typeof ds.manager) => {
        const existing = await this.repository.getById(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminAccountingSettlementNotFoundException();
        if (existing.status === 'APPROVED') throw new AdminAccountingSettlementConflictException();
        const updated = await this.repository.verifySettlement(
          manager,
          validLibraryId,
          validId,
          {
            status: resolvedStatus,
            resolutionAction: dto.resolutionAction ?? null,
            approvedBy: validActorId ?? (dto.approvedBy?.trim() || 'ADMIN'),
            adminNotes: dto.adminNotes?.trim() ?? null,
            discrepancyReason: dto.discrepancyReason?.trim() ?? null,
            verifiedCashAmount: dto.verifiedCashAmount,
          },
          validBranchId,
        );
        if (!updated) throw new AdminAccountingSettlementConflictException();
        return updated;
      };
      const updated =
        typeof ds.transaction === 'function' ? await ds.transaction(executeVerify) : await executeVerify(ds.manager);
      return { success: true, message: 'ADMIN.DAILY_SETTLEMENT_VERIFIED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingSettlementTransactionFailedException();
    }
  }
}
