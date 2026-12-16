// RESPONSIBILITY: Service orchestrating manager lockers listing, allotment, release, and lost-key reporting.
// FLOW: ManagerLockersManagementCommandController | ManagerLockersManagementQueryController -> ManagerLockersManagementService -> DataSource | ManagerLockersManagementRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerLockersManagementDatabaseUnavailableException,
  ManagerLockersManagementTransactionFailedException,
  ManagerLockersManagementValidationException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import { ManagerLockersManagementRepository } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  AllotManagerLockerDto,
  CreateManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-lockers-management.service implementation.
 */
@Injectable()
export class ManagerLockersManagementService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerLockersManagementRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerLockersManagementValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerLockersManagementDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listLockers(
    libraryId: string | undefined,
    query: ManagerLockersListQueryDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listLockers(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.LOCKERS_LISTED',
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
      throw new ManagerLockersManagementTransactionFailedException();
    }
  }

  async allotLocker(
    libraryId: string | undefined,
    lockerId: string,
    dto: AllotManagerLockerDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validLockerId = this.assertUuid(lockerId, 'lockerId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.allotLocker(em, validLibraryId, validLockerId, dto));
      return {
        success: true,
        message: 'MANAGER.LOCKER_ALLOTTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerLockersManagementTransactionFailedException();
    }
  }

  /**
   * @description Executes releaseLocker operation.
   * @returns Promise resolving to the operation result.
   */
  async releaseLocker(libraryId: string | undefined, lockerId: string): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validLockerId = this.assertUuid(lockerId, 'lockerId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.releaseLocker(em, validLibraryId, validLockerId));
      return {
        success: true,
        message: 'MANAGER.LOCKER_RELEASED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerLockersManagementTransactionFailedException();
    }
  }

  async reportLostKey(
    libraryId: string | undefined,
    lockerId: string,
    dto: ReportLostLockerKeyDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validLockerId = this.assertUuid(lockerId, 'lockerId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.reportLostKey(em, validLibraryId, validLockerId, dto));
      return {
        success: true,
        message: 'MANAGER.LOCKER_LOST_KEY_REPORTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerLockersManagementTransactionFailedException();
    }
  }

  async createLocker(
    libraryId: string | undefined,
    dto: CreateManagerLockerDto,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createLocker(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.LOCKER_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerLockersManagementTransactionFailedException();
    }
  }

  async listMemberOptions(libraryId?: string, branchId?: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listMemberOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true as const,
        message: 'MANAGER.LOCKER_MEMBER_OPTIONS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerLockersManagementTransactionFailedException();
    }
  }
}
