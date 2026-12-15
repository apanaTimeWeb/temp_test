// RESPONSIBILITY: Service orchestrating member blacklist & ban revocation.
// FLOW: AdminMembersBlacklistCommandController | AdminMembersBlacklistQueryController -> AdminMembersBlacklistService -> DataSource | AdminMembersBlacklistRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminMembersBlacklistCreateDto,
  AdminMembersBlacklistRevokeDto,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-dto/admin-members-blacklist.dto.js';
import {
  AdminMembersBlacklistDatabaseUnavailableException,
  AdminMembersBlacklistNotFoundException,
  AdminMembersBlacklistTransactionFailedException,
  AdminMembersBlacklistValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-exceptions/admin-members-blacklist.exceptions.js';
import { AdminMembersBlacklistRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-members-blacklist.service implementation.
 */
@Injectable()
export class AdminMembersBlacklistService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersBlacklistRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminMembersBlacklistValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersBlacklistDatabaseUnavailableException();
    return this.dataSource;
  }

  /**
   * @description Executes listEntries operation.
   * @returns Promise resolving to the operation result.
   */
  async listEntries(
    libraryId?: string,
    branchId?: string,
    status?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminMembersBlacklistDomain[]>> {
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
      );
      return {
        success: true,
        message: 'ADMIN.BLACKLIST_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersBlacklistTransactionFailedException();
    }
  }

  /**
   * @description Executes createEntry operation.
   * @returns Promise resolving to the operation result.
   */
  async createEntry(libraryId: string | undefined, rawInput: unknown, trustedActorId?: string): Promise<ApiSuccess<AdminMembersBlacklistDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersBlacklistValidationException('Invalid blacklist payload');
    const dto = plainToInstance(AdminMembersBlacklistCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminMembersBlacklistValidationException('Validation failed', fieldErrors);
    }

    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const created = await this.repository.createBlacklistEntry(manager, {
          libraryId: validLibraryId,
          memberId: dto.memberId?.toLowerCase() ?? null,
          branchId: dto.branchId?.toLowerCase() ?? null,
          studentName: dto.studentName.trim(),
          phone: dto.phone.replace(/\s+/g, ''),
          reason: dto.reason.trim(),
          category: dto.category ?? 'OTHER',
          banScope: dto.banScope ?? 'BRANCH_SPECIFIC',
          banDuration: dto.banDuration ?? 'PERMANENT',
          blacklistedBy: validActorId ?? dto.blacklistedBy.trim(),
          previousSeat: dto.previousSeat?.trim() ?? null,
          banValidUntil: dto.banValidUntil?.slice(0, 10) ?? null,
          incidentDate: dto.incidentDate?.slice(0, 10) ?? null,
          incidentLocation: dto.incidentLocation?.trim() ?? null,
          firRefNo: dto.firRefNo?.trim() ?? null,
          revokedSeat: dto.revokedSeat ?? false,
          revokedLocker: dto.revokedLocker ?? false,
          blockedBiometric: dto.blockedBiometric ?? true,
          confiscatedDeposit: dto.confiscatedDeposit ?? false,
          incidentNotes: dto.incidentNotes?.trim() ?? null,
        });
        return { success: true, message: 'ADMIN.BLACKLIST_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersBlacklistTransactionFailedException();
    }
  }

  /**
   * @description Executes revokeEntry operation.
   * @returns Promise resolving to the operation result.
   */
  async revokeEntry(
    libraryId: string | undefined,
    entryId: string,
    branchId?: string,
    rawInput?: unknown,
    trustedActorId?: string,
  ): Promise<ApiSuccess<AdminMembersBlacklistDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(entryId, 'entryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = trustedActorId?.trim() ? this.assertUuid(trustedActorId, 'actorId') : undefined;
    const dto = rawInput && typeof rawInput === 'object' ? plainToInstance(AdminMembersBlacklistRevokeDto, rawInput) : undefined;
    if (dto) {
      const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
      if (errors.length > 0) {
        const fieldErrors: Record<string, string[]> = {};
        for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
        throw new AdminMembersBlacklistValidationException('Validation failed', fieldErrors);
      }
    }
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const updated = await this.repository.revokeBlacklistEntry(
          manager,
          validLibraryId,
          validId,
          validBranchId,
          {
            pardonReason: dto?.pardonReason?.trim() || 'Administrative pardon',
            pardonedBy: dto?.pardonedBy?.trim() || validActorId || 'Admin',
          },
        );
        if (!updated) throw new AdminMembersBlacklistNotFoundException();
        return { success: true, message: 'ADMIN.BLACKLIST_REVOKED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminMembersBlacklistTransactionFailedException();
    }
  }
}
