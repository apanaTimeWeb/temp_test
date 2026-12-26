// RESPONSIBILITY: Query controller for accounting financial P&L reports with RAG projection (Rule 48, Rule 117).
// FLOW: HTTP Request -> JwtAuthGuard -> RolesGuard -> CoreFeatureEntitlementGuard -> CoreRateLimitTierGuard -> AdminAccountingFinancialReportsQueryController -> Service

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

import { ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';
import { AdminAccountingFinancialReportQueryDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-dto/admin-accounting-financial-reports.dto.js';
import { mapAdminAccountingFinancialReportsListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-mappers/admin-accounting-financial-reports-rag.mapper.js';
import { AdminAccountingFinancialReportsService } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-services/admin-accounting-financial-reports.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingFinancialReportDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';

@ApiTags('Admin Accounting - Financial Reports')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard, CorePlanCapabilityGuard, CoreRateLimitTierGuard)
@RequireFeature('admin:accounting-financial-reports')
@RequirePlanCapability('advancedReports')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER, AdminRole.OWNER, AdminRole.LIBRARY_ADMIN)
@Controller('api/v1/admin/accounting/reports/financial')
export class AdminAccountingFinancialReportsQueryController {
  constructor(private readonly service: AdminAccountingFinancialReportsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER)
  @ApiOperation({ summary: 'Get aggregated P&L financial report (income, expenses, refunds, category breakdown)' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Financial P&L report generated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID or date range.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable.' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'startDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'endDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getFinancialReport(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingFinancialReportQueryDto,
  ): Promise<ApiSuccess<AdminAccountingFinancialReportDomain> | unknown> {
    const res = await this.service.getFinancialReport(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query?.startDate,
      query?.endDate,
    );
    return query?.format === 'rag' ? mapAdminAccountingFinancialReportsListToRag(res) : res;
  }
}
