// RESPONSIBILITY: Service orchestrating manager members directory reads, CSV export, and updates.
// FLOW: ManagerMembersDirectoryCommandController | ManagerMembersDirectoryQueryController -> ManagerMembersDirectoryService -> DataSource | ManagerMembersDirectoryRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerMembersDirectoryDatabaseUnavailableException,
  ManagerMembersDirectoryTransactionFailedException,
  ManagerMembersDirectoryValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';
import { ManagerMembersDirectoryRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersDirectoryDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type {
  GraduateManagerMemberDto,
  ManagerMembersDirectoryListQueryDto,
  UpdateManagerMemberProfileDto,
  UpdateManagerMemberStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-members-directory.service implementation.
 */
@Injectable()
export class ManagerMembersDirectoryService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersDirectoryRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerMembersDirectoryValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerMembersDirectoryDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listMembers(
    libraryId: string | undefined,
    query: ManagerMembersDirectoryListQueryDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listMembers(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.MEMBERS_DIRECTORY_LISTED',
        data: items,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersDirectoryTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerMembersDirectoryListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listMembersForExport(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Phone', 'Email', 'Status', 'Seat', 'Shift', 'Join Date', 'Expiry Date'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.name),
          escape(r.phone),
          escape(r.email),
          escape(r.status),
          escape(r.seat ?? ''),
          escape(r.shift ?? ''),
          escape(r.joinDate),
          escape(r.expiryDate),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.MEMBERS_DIRECTORY_EXPORTED',
        data: {
          filename: `manager-members-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersDirectoryTransactionFailedException();
    }
  }

  /**
   * @description Executes getMemberById operation.
   * @returns Promise resolving to the operation result.
   */
  async getMemberById(libraryId: string | undefined, id: string): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getMemberById(ds.manager, validLibraryId, validId);
      return {
        success: true,
        message: 'MANAGER.MEMBER_DETAIL_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersDirectoryTransactionFailedException();
    }
  }

  async updateMemberStatus(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerMemberStatusDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateMemberStatus(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.MEMBER_STATUS_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersDirectoryTransactionFailedException();
    }
  }

  async graduateMember(
    libraryId: string | undefined,
    id: string,
    dto: GraduateManagerMemberDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.graduateMember(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.MEMBER_GRADUATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersDirectoryTransactionFailedException();
    }
  }

  async updateMemberProfile(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerMemberProfileDto,
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateMemberProfile(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.MEMBER_PROFILE_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersDirectoryTransactionFailedException();
    }
  }

  async getEditOptions(libraryId?: string, branchId?: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.getEditOptions(ds.manager, validLibraryId, validBranchId);
      return { success: true as const, message: 'MANAGER.MEMBERS_DIRECTORY_EDIT_OPTIONS', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersDirectoryTransactionFailedException();
    }
  }
}
