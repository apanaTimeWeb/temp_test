// RESPONSIBILITY: Query controller for admin seats management (Rule 48).
// FLOW: HTTP request -> AdminSeatsManagementQueryController -> AdminSeatsManagementService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSeatsManagementListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management-rag.mapper.js';
import { ADMIN_SEATS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';
import { AdminSeatsManagementListQueryDto } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-dto/admin-seats-management.dto.js';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';

@ApiTags('Admin Seats - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats')
export class AdminSeatsManagementQueryController {
  constructor(private readonly service: AdminSeatsManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List physical seats for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listSeats(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminSeatsManagementListQueryDto = new AdminSeatsManagementListQueryDto(),
  ): Promise<ApiSuccess<AdminSeatsManagementDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.listSeats(
      libraryId,
      authorizedBranchId,
      query.status,
      query.page,
      query.limit,
      query.search,
    );
    if (query.format === 'rag') {
      return mapAdminSeatsManagementListToRag(res.data);
    }
    return res;
  }
}
