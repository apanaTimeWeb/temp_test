// RESPONSIBILITY: Service orchestrating manager branch info reads and updates.
// FLOW: ManagerSettingsBranchInfoCommandController | ManagerSettingsBranchInfoQueryController -> ManagerSettingsBranchInfoService -> DataSource | ManagerSettingsBranchInfoRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerSettingsBranchInfoDatabaseUnavailableException,
  ManagerSettingsBranchInfoTransactionFailedException,
  ManagerSettingsBranchInfoValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-exceptions/manager-settings-branch-info.exceptions.js';
import { ManagerSettingsBranchInfoRepository } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-repositories/manager-settings-branch-info.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerBranchInfoDomain } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import type { UpdateManagerBranchInfoDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-settings-branch-info.service implementation.
 */
@Injectable()
export class ManagerSettingsBranchInfoService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSettingsBranchInfoRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerSettingsBranchInfoValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerSettingsBranchInfoDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes getBranchInfo operation.
   * @returns Promise resolving to the operation result.
   */
  async getBranchInfo(libraryId?: string, branchId?: string): Promise<ApiSuccess<ManagerBranchInfoDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.getBranchInfo(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.BRANCH_INFO_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsBranchInfoTransactionFailedException();
    }
  }

  async updateBranchInfo(
    libraryId: string | undefined,
    dto: UpdateManagerBranchInfoDto,
  ): Promise<ApiSuccess<ManagerBranchInfoDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateBranchInfo(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.BRANCH_INFO_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsBranchInfoTransactionFailedException();
    }
  }
}
