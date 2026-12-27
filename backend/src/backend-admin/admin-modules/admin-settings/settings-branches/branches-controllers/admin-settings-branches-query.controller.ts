// RESPONSIBILITY: Query controller for admin branch settings (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsBranchesQueryController -> AdminSettingsBranchesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_SETTINGS_BRANCHES_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';
import {
  AdminSettingsBranchManagerOptionDto,
  AdminSettingsBranchManagerOptionsQueryDto,
  AdminSettingsBranchQuotaResponseDto,
  AdminSettingsBranchesListQueryDto,
  AdminSettingsBranchResponseDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-dto/admin-settings-branches.dto.js';
import { mapAdminSettingsBranchesListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches-rag.mapper.js';
import { AdminSettingsBranchesService } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-services/admin-settings-branches.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Admin Settings - Branches')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:settings-branches')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/branches')
export class AdminSettingsBranchesQueryController {
  constructor(private readonly service: AdminSettingsBranchesService) {}

  @Get('quota')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'Get active plan branch quota usage for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsBranchQuotaResponseDto })
  getBranchQuota(
    @AdminTenantId() libraryId?: string,
  ): Promise<ApiSuccess<AdminSettingsBranchQuotaResponseDto>> {
    return this.service.getBranchQuota(libraryId);
  }

  @Get('manager-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'List active staff eligible for branch manager assignment' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, type: [AdminSettingsBranchManagerOptionDto] })
  listManagerOptions(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminSettingsBranchManagerOptionsQueryDto,
  ): Promise<ApiSuccess<AdminSettingsBranchManagerOptionDto[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    return this.service.listManagerOptions(libraryId, authorizedBranchId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'List branch operational settings for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, type: [AdminSettingsBranchResponseDto] })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listBranches(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminSettingsBranchesListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    const res = await this.service.listBranches(libraryId, authorizedBranchId, query);
    return query?.format === 'rag' ? mapAdminSettingsBranchesListToRag(res) : res;
  }
}
