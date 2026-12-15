// RESPONSIBILITY: Service orchestrating group admissions inside a database transaction.
// FLOW: ManagerMembersGroupAdmissionCommandController | ManagerMembersGroupAdmissionQueryController -> ManagerMembersGroupAdmissionService -> DataSource | ManagerMembersGroupAdmissionRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerGroupAdmissionDatabaseUnavailableException,
  ManagerGroupAdmissionTransactionFailedException,
  ManagerGroupAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { ManagerMembersGroupAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerGroupAdmissionDomain } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type {
  CreateManagerGroupAdmissionDto,
  ManagerGroupAdmissionListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-members-group-admission.service implementation.
 */
@Injectable()
export class ManagerMembersGroupAdmissionService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersGroupAdmissionRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerGroupAdmissionValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerGroupAdmissionDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listGroups operation.
   * @returns Promise resolving to the operation result.
   */
  async listGroups(
    libraryId?: string,
    query: ManagerGroupAdmissionListQueryDto = {},
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listGroups(ds.manager, validLibraryId, {
        ...query,
        ...(validBranchId ? { branchId: validBranchId } : {}),
      });
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.GROUP_ADMISSIONS_LISTED',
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
      throw new ManagerGroupAdmissionTransactionFailedException();
    }
  }

  /**
   * @description Executes getGroupById operation.
   * @returns Promise resolving to the operation result.
   */
  async getGroupById(libraryId: string | undefined, id: string): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getGroupById(ds.manager, validLibraryId, validId);
      return {
        success: true,
        message: 'MANAGER.GROUP_ADMISSION_FETCHED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerGroupAdmissionTransactionFailedException();
    }
  }

  async createGroupAdmission(
    libraryId: string | undefined,
    dto: CreateManagerGroupAdmissionDto,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createGroupAdmission(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.GROUP_ADMISSION_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerGroupAdmissionTransactionFailedException();
    }
  }

  async getBranchContext(libraryId?: string): Promise<ApiSuccess<{ branchId: string | null }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();
    try {
      const data = await this.repository.getBranchContext(ds.manager, validLibraryId);
      return { success: true, message: 'MANAGER.GROUP_ADMISSION_BRANCH_CONTEXT', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerGroupAdmissionTransactionFailedException();
    }
  }

  async getGroupOptions(libraryId?: string, branchId?: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.getGroupOptions(ds.manager, validLibraryId, validBranchId);
      return { success: true as const, message: 'MANAGER.GROUP_ADMISSION_OPTIONS_LOADED', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerGroupAdmissionTransactionFailedException();
    }
  }
}
