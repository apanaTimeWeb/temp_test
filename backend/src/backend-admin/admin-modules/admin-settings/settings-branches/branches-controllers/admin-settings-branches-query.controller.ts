// RESPONSIBILITY: Query controller for admin branch settings (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsBranchesQueryController -> AdminSettingsBranchesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSettingsBranchesListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches-rag.mapper.js';
import { ADMIN_SETTINGS_BRANCHES_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';
import { AdminSettingsBranchResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-dto/admin-settings-branches.dto.js';
import { AdminSettingsBranchesService } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-services/admin-settings-branches.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Admin Settings - Branches')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/branches')
export class AdminSettingsBranchesQueryController {
  constructor(private readonly service: AdminSettingsBranchesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'List branch operational settings for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Tenant library UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: [AdminSettingsBranchResponseDto] })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false })
  async listBranches(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const res = await this.service.listBranches(libraryId);
    const filtered = authorizedBranchId
      ? { ...res, data: res.data.filter((b) => b.id.toLowerCase() === authorizedBranchId) }
      : res;
    if (format === 'rag') {
      return mapAdminSettingsBranchesListToRag(filtered.data);
    }
    return filtered;
  }
}
