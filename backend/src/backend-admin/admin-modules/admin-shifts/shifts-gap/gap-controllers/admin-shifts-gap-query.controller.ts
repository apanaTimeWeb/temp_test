// RESPONSIBILITY: Query controller for shift capacity gap analytics (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { mapAdminShiftsGapListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SHIFTS_GAP_RATE_TIER } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-constants/admin-shifts-gap.constants.js';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';
import { AdminShiftsGapService } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-services/admin-shifts-gap.service.js';
@ApiTags('Admin Shifts - Gap Analysis')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/shifts/gap')
export class AdminShiftsGapQueryController {
  constructor(private readonly service: AdminShiftsGapService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Compute seat capacity gap per shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false })
  async getShiftGaps(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminShiftsGapItemDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const res = await this.service.getShiftGaps(libraryId, authorizedBranchId);
    if (format === 'rag') {
      return mapAdminShiftsGapListToRag(res.data);
    }
    return res;
  }
}
