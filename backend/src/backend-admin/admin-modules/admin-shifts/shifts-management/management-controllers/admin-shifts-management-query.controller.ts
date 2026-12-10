// RESPONSIBILITY: Query controller for admin shifts management (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { mapAdminShiftsManagementListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SHIFTS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';
@ApiTags('Admin Shifts - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/shifts')
export class AdminShiftsManagementQueryController {
  constructor(private readonly service: AdminShiftsManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List shifts for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false })
  async listShifts(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const res = await this.service.listShifts(libraryId, authorizedBranchId);
    if (format === 'rag') {
      return mapAdminShiftsManagementListToRag(res.data);
    }
    return res;
  }
}
