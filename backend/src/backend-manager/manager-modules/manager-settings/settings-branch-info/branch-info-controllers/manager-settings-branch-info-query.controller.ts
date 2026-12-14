// RESPONSIBILITY: Query & Command controllers for manager branch info (Rule 48).
// FLOW: HTTP request -> ManagerSettingsBranchInfoQueryController -> ManagerSettingsBranchInfoService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSettingsBranchInfoListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info-rag.mapper.js';
import { MANAGER_BRANCH_INFO_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import { ManagerBranchInfoQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import { ManagerSettingsBranchInfoService } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerBranchInfoDomain } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';

@ApiTags('Manager Settings - Branch Info')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/branch-info')
export class ManagerSettingsBranchInfoQueryController {
  constructor(private readonly service: ManagerSettingsBranchInfoService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_BRANCH_INFO_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get branch profile, timings, support contact, and Wi-Fi credentials' })
  async getBranchInfo(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerBranchInfoQueryDto,
  ): Promise<ApiSuccess<ManagerBranchInfoDomain | unknown>> {
    const result = await this.service.getBranchInfo(libraryId, query.branchId);
    if (query.format === 'rag') {
      return mapManagerSettingsBranchInfoListToRag(result) as ApiSuccess<unknown>;
    }
    return result;
  }
}
