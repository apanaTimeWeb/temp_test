// RESPONSIBILITY: Command controller for analytics billing reports & export (Rule 48, ISSUE-036).
// FLOW: HTTP request -> SuperadminValidationPipe -> SuperadminAnalyticsBillingReportsCommandController -> SuperadminAnalyticsBillingReportsService -> response envelope

import { Body, Controller, HttpStatus, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  Roles,
  UserRole,
} from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsBillingReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-billing-report-export-request.dto.js';
import { SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-billing-report-overview-response.dto.js';
import { SuperadminAnalyticsBillingReportsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-command-response.dto.js';
import { SuperadminAnalyticsBillingReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-filter.dto.js';
import {
  SuperadminAnalyticsBillingReportsService,
  type BillingAnalyticsExportResult,
  type BillingAnalyticsReportOverview,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

/**
 * Command controller for billing analytics report queries and exports.
 * Intent: Handle validated POST report queries and awaited export commands with idempotency protection.
 * Edge Cases: Rejects unvalidated or unknown payload fields via SuperadminValidationPipe.
 * Side Effects: Enforces Idempotency-Key header via SuperadminIdempotencyInterceptor.
 * AI Notes: Thin HTTP boundary only (Rule 48).
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-billing-reports')
@Controller([
  `api/v1/${SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX}`,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX,
])
export class SuperadminAnalyticsBillingReportsCommandController {
  constructor(private readonly service: SuperadminAnalyticsBillingReportsService) {}

  /**
   * @description Executes a parameterized billing analytics report query via POST.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param body - Validated filter DTO.
   * @returns Promise resolving to BillingAnalyticsReportOverview.
   */
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-billing-reports (root)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Computed billing analytics report',
    type: SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter body or missing Idempotency-Key' })
  @Post()
  async queryReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminAnalyticsBillingReportsFilterDto,
  ): Promise<BillingAnalyticsReportOverview> {
    return this.service.getReport(resolveVerifiedSuperadminActor(req), {
      libraryId: body?.libraryId,
      branchId: body?.branchId,
      plan: body?.plan,
      status: body?.status,
      adminId: body?.adminId,
      paymentStatus: body?.paymentStatus,
      dateRange: body?.dateRange,
      searchQuery: body?.searchQuery,
      page: body?.page,
      limit: body?.limit,
      sortBy: body?.sortBy,
      sortOrder: body?.sortOrder,
      startDate: body?.startDate,
      endDate: body?.endDate,
    });
  }

  /**
   * @description Generates an awaited billing analytics report export payload.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param body - Validated export request DTO.
   * @returns Promise resolving to BillingAnalyticsExportResult.
   */
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-billing-reports (export)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Exported billing analytics report snapshot',
    type: SuperadminAnalyticsBillingReportsCommandResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export body or missing Idempotency-Key' })
  @Post('export')
  async exportReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminAnalyticsBillingReportsBillingReportExportRequestDto,
  ): Promise<BillingAnalyticsExportResult> {
    return this.service.exportReport(resolveVerifiedSuperadminActor(req), {
      libraryId: body?.libraryId,
      startDate: body?.startDate,
      endDate: body?.endDate,
      exportFormat: body?.exportFormat,
      format: body?.format,
      filters: body?.filters,
    });
  }
}
