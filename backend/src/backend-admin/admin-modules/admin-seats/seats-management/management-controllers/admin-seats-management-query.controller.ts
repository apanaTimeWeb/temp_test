// RESPONSIBILITY: Query controller for admin seats management (Rule 48).
// FLOW: HTTP request -> AdminSeatsManagementQueryController -> AdminSeatsManagementService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_SEATS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';
import { AdminSeatsManagementListQueryDto } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-dto/admin-seats-management.dto.js';
import { mapAdminSeatsManagementListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management-rag.mapper.js';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';
import type { AdminSeatShiftOption } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-types/admin-seats-management.types.js';

@ApiTags('Admin Seats - Management')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:seats-management')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats')
export class AdminSeatsManagementQueryController {
  constructor(private readonly service: AdminSeatsManagementService) {}

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List active shifts for seat shift dropdown (tenant/branch scoped)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active shifts listed' })
  @ApiQuery({ name: 'branchId', required: false })
  async listShifts(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminSeatShiftOption[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    return this.service.listShifts(libraryId, authorizedBranchId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List physical seats for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seats listed' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'] })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listSeats(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminSeatsManagementListQueryDto = new AdminSeatsManagementListQueryDto(),
  ): Promise<ApiSuccess<AdminSeatsManagementDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.listSeats(libraryId, authorizedBranchId, query.status, query.page, query.limit, query.search);
    return query.format === 'rag' ? mapAdminSeatsManagementListToRag(res) : res;
  }
}
