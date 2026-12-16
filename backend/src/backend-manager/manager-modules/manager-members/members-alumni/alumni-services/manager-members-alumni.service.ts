// RESPONSIBILITY: Service orchestrating manager alumni directory and member exit archival.
// FLOW: ManagerMembersAlumniCommandController | ManagerMembersAlumniQueryController -> ManagerMembersAlumniService -> DataSource | ManagerMembersAlumniRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerMembersAlumniDatabaseUnavailableException,
  ManagerMembersAlumniTransactionFailedException,
  ManagerMembersAlumniValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';
import { ManagerMembersAlumniRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type {
  CreateManagerAlumniRecordDto,
  ManagerMembersAlumniListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-members-alumni.service implementation.
 */
@Injectable()
export class ManagerMembersAlumniService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersAlumniRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerMembersAlumniValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerMembersAlumniDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listAlumni operation.
   * @returns Promise resolving to the operation result.
   */
  async listAlumni(
    libraryId?: string,
    query: ManagerMembersAlumniListQueryDto = {},
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listAlumni(ds.manager, validLibraryId, {
        ...query,
        ...(validBranchId ? { branchId: validBranchId } : {}),
      });
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.ALUMNI_LISTED',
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
      throw new ManagerMembersAlumniTransactionFailedException();
    }
  }

  async createAlumniRecord(
    libraryId: string | undefined,
    dto: CreateManagerAlumniRecordDto,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.archiveMemberAsAlumni(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.ALUMNI_RECORDED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersAlumniTransactionFailedException();
    }
  }

  async listActiveMembers(
    libraryId?: string,
    branchId?: string,
  ): Promise<
    ApiSuccess<
      Array<{
        id: string;
        memberCode: string;
        name: string;
        phone: string;
        department: string | null;
        status: string;
        seat: string | null;
        securityDeposit: number;
      }>
    >
  > {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listActiveMembers(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.ALUMNI_ACTIVE_MEMBERS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersAlumniTransactionFailedException();
    }
  }

  async deleteAlumniRecord(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.deleteAlumniRecord(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.ALUMNI_DELETED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersAlumniTransactionFailedException();
    }
  }
}
