// RESPONSIBILITY: Service orchestrating member enrollment, directory, and updates.
// FLOW: AdminMembersDirectoryCommandController | AdminMembersDirectoryQueryController -> AdminMembersDirectoryService -> DataSource | AdminMembersDirectoryRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminMembersDirectoryCreateDto,
  AdminMembersDirectoryGrantWaiverDto,
  AdminMembersDirectoryUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory.dto.js';
import {
  AdminMembersDirectoryConflictException,
  AdminMembersDirectoryDatabaseUnavailableException,
  AdminMembersDirectoryNotFoundException,
  AdminMembersDirectoryTransactionFailedException,
  AdminMembersDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';
import { AdminMembersDirectoryRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersDirectoryDomain,
  AdminMemberLedgerDomain,
  AdminMemberWaiverDomain,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-members-directory.service implementation.
 */
@Injectable()
export class AdminMembersDirectoryService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersDirectoryRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminMembersDirectoryValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersDirectoryDatabaseUnavailableException();
    return this.dataSource;
  }

  async listMembers(
    libraryId?: string,
    branchId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim().toUpperCase() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.MEMBERS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }

  /**
   * @description Executes getMember operation.
   * @returns Promise resolving to the operation result.
   */
  async getMember(libraryId: string | undefined, memberId: string, branchId?: string): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.repository.findById(ds.manager, validLibraryId, validMemberId, validBranchId);
      if (!item) throw new AdminMembersDirectoryNotFoundException();
      return { success: true, message: 'ADMIN.MEMBER_RETRIEVED', data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }

  async getMemberLedger(libraryId: string | undefined, memberId: string, branchId?: string): Promise<ApiSuccess<AdminMemberLedgerDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const ledger = await this.repository.getMemberLedger(ds.manager, validLibraryId, validMemberId, validBranchId);
      if (!ledger) throw new AdminMembersDirectoryNotFoundException();
      return { success: true, message: 'ADMIN.MEMBER_LEDGER_RETRIEVED', data: ledger, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }

  /**
   * @description Executes createMember operation.
   * @returns Promise resolving to the operation result.
   */
  async createMember(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersDirectoryValidationException('Invalid member payload');
    const dto = plainToInstance(AdminMembersDirectoryCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersDirectoryValidationException('Validation failed', fieldErrors);
    }
    if (dto.name.trim().length === 0) throw new AdminMembersDirectoryValidationException('Member name must not be blank');

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const branchOk = await this.repository.branchExists(manager, validLibraryId, dto.branchId.toLowerCase());
        if (!branchOk) throw new AdminMembersDirectoryNotFoundException();
        const created = await this.repository.createMember(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          name: dto.name.trim(),
          email: dto.email.trim().toLowerCase(),
          phone: dto.phone.replace(/\s+/g, ''),
          planId: dto.planId?.toLowerCase() ?? null,
          shiftId: dto.shiftId?.toLowerCase() ?? null,
          seatId: dto.seatId?.toLowerCase() ?? null,
          lockerId: dto.lockerId?.toLowerCase() ?? null,
          enquiryId: dto.enquiryId?.toLowerCase() ?? null,
          category: dto.category?.trim() ?? null,
          department: dto.department?.trim() ?? null,
          joinDate: dto.joinDate.slice(0, 10),
          expiryDate: dto.expiryDate.slice(0, 10),
          totalPaidMinor: dto.totalPaidMinor ?? 0,
          dueFeeMinor: dto.dueFeeMinor ?? 0,
          currency: dto.currency ?? 'INR',
        });
        return { success: true, message: 'ADMIN.MEMBER_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      if ((err as { code?: string })?.code === '23505') throw new AdminMembersDirectoryConflictException();
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }

  async updateMember(
    libraryId: string | undefined,
    memberId: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersDirectoryValidationException('Invalid member update payload');
    const dto = plainToInstance(AdminMembersDirectoryUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersDirectoryValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateMember(
        ds.manager,
        validLibraryId,
        validMemberId,
        {
          name: dto.name?.trim(),
          phone: dto.phone?.replace(/\s+/g, ''),
          planId: dto.planId?.toLowerCase(),
          shiftId: dto.shiftId?.toLowerCase(),
          seatId: dto.seatId?.toLowerCase(),
          lockerId: dto.lockerId?.toLowerCase(),
          status: dto.status,
          feeStatus: dto.feeStatus,
          expiryDate: dto.expiryDate?.slice(0, 10),
          category: dto.category?.trim(),
          department: dto.department?.trim(),
        },
        validBranchId,
      );
      if (!updated) throw new AdminMembersDirectoryNotFoundException();
      return { success: true, message: 'ADMIN.MEMBER_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }

  async deleteMember(libraryId: string | undefined, memberId: string, branchId?: string): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeleteMember(ds.manager, validLibraryId, validMemberId, validBranchId);
      if (!deleted) throw new AdminMembersDirectoryNotFoundException();
      return { success: true, message: 'ADMIN.MEMBER_DELETED', data: { deleted: true }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }

  async grantWaiver(
    libraryId: string | undefined,
    memberId: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<AdminMemberWaiverDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersDirectoryValidationException('Invalid waiver payload');
    const dto = plainToInstance(AdminMembersDirectoryGrantWaiverDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersDirectoryValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const created = await this.repository.grantMemberWaiver(manager, {
          libraryId: validLibraryId,
          memberId: validMemberId,
          branchId: validBranchId,
          category: dto.category,
          amountMinor: dto.amountMinor,
          reason: dto.reason.trim(),
        });
        if (!created) throw new AdminMembersDirectoryNotFoundException();
        return { success: true, message: 'ADMIN.MEMBER_WAIVER_GRANTED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }

  async listOptions(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<{
    plans: Array<{ id: string; name: string; priceMinor: string; durationDays: number }>;
    shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
    seats: Array<{ id: string; seatCode: string }>;
    lockers: Array<{ id: string; lockerCode: string }>;
  }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.listOptions(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.MEMBER_OPTIONS_LISTED', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersDirectoryTransactionFailedException();
    }
  }
}
