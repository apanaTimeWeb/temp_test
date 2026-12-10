// RESPONSIBILITY: Query & Command controllers for manager branch info (Rule 48).
// FLOW: HTTP request -> ManagerSettingsBranchInfoCommandController -> ManagerSettingsBranchInfoService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSettingsBranchInfoListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info-rag.mapper.js';
import { MANAGER_BRANCH_INFO_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import {
  ManagerBranchInfoQueryDto,
  UpdateManagerBranchInfoDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import { ManagerSettingsBranchInfoService } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerBranchInfoDomain } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';

@ApiTags('Manager Settings - Branch Info')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/branch-info')
export class ManagerSettingsBranchInfoCommandController {
  constructor(private readonly service: ManagerSettingsBranchInfoService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_BRANCH_INFO_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update branch operational timings, support contact, or Wi-Fi credentials' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateBranchInfo(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: UpdateManagerBranchInfoDto,
  ): Promise<ApiSuccess<ManagerBranchInfoDomain>> {
    return this.service.updateBranchInfo(libraryId, dto);
  }
}
