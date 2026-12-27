// RESPONSIBILITY: Query controller for seat gap & revenue loss reports with RAG projection (Rule 48, Rule 117).
// FLOW: HTTP Request -> JwtAuthGuard -> RolesGuard -> CoreFeatureEntitlementGuard -> CoreRateLimitTierGuard -> AdminAccountingSeatGapReportQueryController -> Service

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { CoreRateLimitTierGuard } from '@/core/http/guards/core-rate-limit-tier.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';
import { AdminAccountingSeatGapReportQueryDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-dto/admin-accounting-seat-gap-report.dto.js';
import { mapAdminAccountingSeatGapReportListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-mappers/admin-accounting-seat-gap-report-rag.mapper.js';
import { AdminAccountingSeatGapReportService } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-services/admin-accounting-seat-gap-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingSeatGapSummaryDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';

@ApiTags('Admin Accounting - Seat Gap Report')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard, CorePlanCapabilityGuard, CoreRateLimitTierGuard)
@RequireFeature('admin:accounting-seat-gap-report')
@RequirePlanCapability('advancedReports')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER, AdminRole.OWNER, AdminRole.LIBRARY_ADMIN)
@Controller('api/v1/admin/accounting/reports/seat-gap')
export class AdminAccountingSeatGapReportQueryController {
  constructor(private readonly service: AdminAccountingSeatGapReportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Get vacant/maintenance seat gap days and estimated revenue loss' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seat gap revenue loss report generated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID, status, or date range.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable.' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'shift', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ['all', 'vacant', 'maintenance'] })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'startDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'endDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'range', required: false, enum: ['today', 'week', 'month', 'last_30_days'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getSeatGapReport(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingSeatGapReportQueryDto,
  ): Promise<ApiSuccess<AdminAccountingSeatGapSummaryDomain> | unknown> {
    const res = await this.service.getSeatGapReport(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query?.shift,
      query?.status,
      query?.search,
      query?.startDate,
      query?.endDate,
      query?.range,
      query?.page,
      query?.limit,
    );
    return query?.format === 'rag' ? mapAdminAccountingSeatGapReportListToRag(res) : res;
  }
}
