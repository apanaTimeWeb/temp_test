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
import type { CreateManagerAlumniRecordDto } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';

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
  async listAlumni(libraryId?: string, branchId?: string): Promise<ApiSuccess<ManagerMembersAlumniDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listAlumni(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.ALUMNI_LISTED',
        data,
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
}
