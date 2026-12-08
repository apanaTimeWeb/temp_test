// RESPONSIBILITY: Query & Command controllers for manager branch info (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_BRANCH_INFO_RATE_TIERS } from '../branch-info-constants/manager-settings-branch-info.constants.ts';
import type { ManagerBranchInfoDomain } from '../branch-info-domain/manager-settings-branch-info.domain.ts';
import {
  ManagerBranchInfoQueryDto,
  UpdateManagerBranchInfoDto,
} from '../branch-info-dto/manager-settings-branch-info.dto.ts';
import { ManagerSettingsBranchInfoService } from '../branch-info-services/manager-settings-branch-info.service.ts';

@ApiTags('Manager Settings - Branch Info')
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
