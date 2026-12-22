// RESPONSIBILITY: Service orchestrating tenant- and branch-scoped manager branch info reads and updates.
// FLOW: controllers -> ManagerSettingsBranchInfoService -> guard helper | ManagerSettingsBranchInfoRepository

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { ManagerSettingsBranchInfoRepository } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-repositories/manager-settings-branch-info.repository.js';
import {
  assertBranchDb,
  assertBranchUuid,
  resolveBranchRequestId,
  resolveScopedBranchInfoId,
  runBranchInfoOp,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info-guard.helper.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerBranchInfoDomain,
  ManagerBranchInfoWifiCredentialsDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import type { UpdateManagerBranchInfoDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import type { ManagerBranchInfoActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-types/manager-settings-branch-info.types.js';

/** Orchestrates branch profile, support contact, and Wi-Fi settings operations. */
@Injectable()
export class ManagerSettingsBranchInfoService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSettingsBranchInfoRepository,
  ) {}

  async getBranchInfo(
    libraryId?: string,
    branchId?: string,
    actor: ManagerBranchInfoActorContext = {},
  ): Promise<ApiSuccess<ManagerBranchInfoDomain>> {
    const validLibraryId = assertBranchUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedBranchInfoId(branchId, actor);
    const ds = assertBranchDb(this.dataSource);

    return runBranchInfoOp(async () => {
      const data = await this.repository.getBranchInfo(ds.manager, validLibraryId, scopedBranchId);
      return {
        success: true,
        message: 'MANAGER.BRANCH_INFO.LOADED',
        data,
        requestId: resolveBranchRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async getWifiCredentials(
    libraryId?: string,
    branchId?: string,
    actor: ManagerBranchInfoActorContext = {},
  ): Promise<ApiSuccess<ManagerBranchInfoWifiCredentialsDomain>> {
    const validLibraryId = assertBranchUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedBranchInfoId(branchId, actor);
    const ds = assertBranchDb(this.dataSource);

    return runBranchInfoOp(async () => {
      const data = await this.repository.getWifiCredentials(ds.manager, validLibraryId, scopedBranchId);
      return {
        success: true,
        message: 'MANAGER.BRANCH_INFO.WIFI_LOADED',
        data,
        requestId: resolveBranchRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async updateBranchInfo(
    libraryId: string | undefined,
    dto: UpdateManagerBranchInfoDto,
    actor: ManagerBranchInfoActorContext = {},
  ): Promise<ApiSuccess<ManagerBranchInfoDomain>> {
    const validLibraryId = assertBranchUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedBranchInfoId(dto.branchId, actor);
    const ds = assertBranchDb(this.dataSource);

    return runBranchInfoOp(async () => {
      const data = await ds.transaction((em) =>
        this.repository.updateBranchInfo(em, validLibraryId, dto, scopedBranchId, actor),
      );
      return {
        success: true,
        message: 'MANAGER.BRANCH_INFO.UPDATED',
        data,
        requestId: resolveBranchRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }
}
