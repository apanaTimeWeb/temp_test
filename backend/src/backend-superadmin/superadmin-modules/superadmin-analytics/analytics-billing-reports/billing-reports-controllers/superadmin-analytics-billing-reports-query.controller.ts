// RESPONSIBILITY: HTTP query boundary of analytics-billing-reports: serves GET /api/v1/superadmin/analytics/billing-reports; verifies actor via guards and delegates to service (Rule 48).
// FLOW: HTTP GET -> SuperadminValidationPipe -> SuperadminAnalyticsBillingReportsQueryController -> SuperadminAnalyticsBillingReportsService -> ResponseInterceptor or RAG markdown

import { Controller, Get, HttpStatus, Query, Req, Res, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  Roles,
  UserRole,
} from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-billing-report-overview-response.dto.js';
import { SuperadminAnalyticsBillingReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-filter.dto.js';
import { SuperadminAnalyticsBillingReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports-rag.mapper.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

import type { BillingAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

interface HttpHeaderSetter {
  setHeader(name: string, value: string): void;
}

/**
 * Query controller for superadmin billing analytics reports.
 * Intent: Serve validated GET billing report metrics and `?format=rag` markdown projections.
 * Edge Cases: Sets `Content-Type: text/markdown; charset=utf-8` when `format === 'rag'`; ResponseInterceptor bypasses JSON wrapping for RAG.
 * Side Effects: None.
 * AI Notes: Thin HTTP read boundary only (Rule 48).
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-billing-reports')
@Controller([
  `api/v1/${SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX}`,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX,
])
export class SuperadminAnalyticsBillingReportsQueryController {
  constructor(private readonly service: SuperadminAnalyticsBillingReportsService) {}

  /**
   * @description Retrieves platform billing analytics metrics or RAG markdown projection.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param query - Validated filter DTO (libraryId, branchId, plan, status, adminId, paymentStatus, dateRange, dates, pagination, sort, format).
   * @param res - Optional passthrough response object for RAG Content-Type header.
   * @returns Billing analytics overview object or markdown string when `?format=rag`.
   */
  @ApiOperation({ summary: 'GET analytics-billing-reports overview' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Platform billing analytics overview',
    type: SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions' })
  @Get()
  async getReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query() query: SuperadminAnalyticsBillingReportsFilterDto,
    @Res({ passthrough: true }) res?: HttpHeaderSetter,
  ): Promise<BillingAnalyticsReportOverview | string> {
    const report = await this.service.getReport(resolveVerifiedSuperadminActor(req), {
      libraryId: query?.libraryId,
      branchId: query?.branchId,
      plan: query?.plan,
      status: query?.status,
      adminId: query?.adminId,
      paymentStatus: query?.paymentStatus,
      dateRange: query?.dateRange,
      searchQuery: query?.searchQuery,
      page: query?.page,
      limit: query?.limit,
      sortBy: query?.sortBy,
      sortOrder: query?.sortOrder,
      startDate: query?.startDate,
      endDate: query?.endDate,
    });

    if (query?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminAnalyticsBillingReportsRagMapper.toRagDocument(report).document;
    }

    return report;
  }
}
