// RESPONSIBILITY: Query controller for admin shifts management (Rule 48, 116).
// FLOW: HTTP request -> AdminShiftsManagementQueryController -> AdminShiftsManagementService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminShiftsManagementListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management-rag.mapper.js';
import { ADMIN_SHIFTS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import { AdminShiftsManagementListQueryDto } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-dto/admin-shifts-management.dto.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

@ApiTags('Admin Shifts - Management')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:shifts-management')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/shifts')
export class AdminShiftsManagementQueryController {
  constructor(private readonly service: AdminShiftsManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List shifts for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Shifts listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant, branch, or pagination parameters' })
  async listShifts(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminShiftsManagementListQueryDto,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    const res = await this.service.listShifts(libraryId, authorizedBranchId, query);
    if (query?.format === 'rag') {
      return mapAdminShiftsManagementListToRag(res);
    }
    return res;
  }
}
