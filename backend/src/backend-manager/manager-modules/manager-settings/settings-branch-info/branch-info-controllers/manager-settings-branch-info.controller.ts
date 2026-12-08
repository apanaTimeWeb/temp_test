// RESPONSIBILITY: Query & Command controllers for manager branch info (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { mapManagerSettingsBranchInfoListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_BRANCH_INFO_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import type { ManagerBranchInfoDomain } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import {
  ManagerBranchInfoQueryDto,
  UpdateManagerBranchInfoDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import { ManagerSettingsBranchInfoService } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info.service.js';

@ApiTags('Manager Settings - Branch Info')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/settings/branch-info')
export class ManagerSettingsBranchInfoQueryController {
  constructor(private readonly service: ManagerSettingsBranchInfoService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_BRANCH_INFO_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get branch profile, timings, support contact, and Wi-Fi credentials' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getBranchInfo(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerBranchInfoQueryDto,
  ): Promise<ApiSuccess<ManagerBranchInfoDomain>> {
    return this.service.getBranchInfo(gymId, query.branchId);
  }
}

@ApiTags('Manager Settings - Branch Info')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/settings/branch-info')
export class ManagerSettingsBranchInfoCommandController {
  constructor(private readonly service: ManagerSettingsBranchInfoService) {}

  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_BRANCH_INFO_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update branch operational timings, support contact, or Wi-Fi credentials' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateBranchInfo(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: UpdateManagerBranchInfoDto,
  ): Promise<ApiSuccess<ManagerBranchInfoDomain>> {
    return this.service.updateBranchInfo(gymId, dto);
  }
}
