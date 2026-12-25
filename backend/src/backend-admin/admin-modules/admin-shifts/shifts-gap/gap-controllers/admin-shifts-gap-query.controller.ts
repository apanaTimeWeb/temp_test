// RESPONSIBILITY: Query controller for shift capacity gap analytics (Rule 48, 116).
// FLOW: HTTP request -> AdminShiftsGapQueryController -> AdminShiftsGapService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminShiftsGapListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap-rag.mapper.js';
import { ADMIN_SHIFTS_GAP_RATE_TIER } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-constants/admin-shifts-gap.constants.js';
import { AdminShiftsGapListQueryDto } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-dto/admin-shifts-gap.dto.js';
import { AdminShiftsGapService } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-services/admin-shifts-gap.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';

@ApiTags('Admin Shifts - Gap Analysis')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:shifts-gap')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/shifts/gap')
export class AdminShiftsGapQueryController {
  constructor(private readonly service: AdminShiftsGapService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Compute seat capacity gap per shift' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false, format: 'uuid' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Shift gap analytics computed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant, branch, or pagination parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden: role, tenant header mismatch, or feature entitlement denied' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Unexpected shift gap query error' })
  async getShiftGaps(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminShiftsGapListQueryDto,
  ): Promise<ApiSuccess<AdminShiftsGapItemDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    const res = await this.service.getShiftGaps(libraryId, authorizedBranchId, query);
    if (query?.format === 'rag') {
      return mapAdminShiftsGapListToRag(res);
    }
    return res;
  }
}
