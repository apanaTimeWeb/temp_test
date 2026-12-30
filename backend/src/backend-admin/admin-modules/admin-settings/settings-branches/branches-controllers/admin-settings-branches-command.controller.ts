// RESPONSIBILITY: Command controller for admin branch settings mutations (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsBranchesCommandController -> AdminSettingsBranchesService -> response envelope

import { Body, Controller, ForbiddenException, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Put, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_SETTINGS_BRANCHES_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';
import {
  AdminSettingsBranchCreateRequestDto,
  AdminSettingsBranchResponseDto,
  AdminSettingsBranchUpsertRequestDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-dto/admin-settings-branches.dto.js';
import { AdminSettingsBranchesService } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-services/admin-settings-branches.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Admin Settings - Branches')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:settings-branches')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/branches')
export class AdminSettingsBranchesCommandController {
  constructor(private readonly service: AdminSettingsBranchesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, type: AdminSettingsBranchResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branch creation payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Branch plan quota reached or subscription inactive' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Branch code already exists' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'Branch creation is restricted to SuperAdmin only' })
  createBranch(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminSettingsBranchCreateRequestDto,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto>> {
    void libraryId;
    void tenantContext;
    void body;
    throw new ForbiddenException({
      message: 'New branches can only be created by SuperAdmin.',
      errorCode: 'BRANCHES.CREATE.SUPERADMIN_ONLY',
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsBranchResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branch settings payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found' })
  @Put(':branchId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'Update operational settings for a specific branch' })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  upsertBranch(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @Body() body: AdminSettingsBranchUpsertRequestDto,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId) ?? branchId;
    return this.service.upsertBranch(libraryId, authorizedBranchId, body, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
