// RESPONSIBILITY: Command controller for analytics security reports & export (Rule 48, ISSUE-036).
// FLOW: HTTP request -> SuperadminValidationPipe -> SuperadminAnalyticsSecurityReportsCommandController -> SuperadminAnalyticsSecurityReportsService -> response envelope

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

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-command-response.dto.js';
import { SuperadminAnalyticsSecurityReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-filter.dto.js';
import { SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-security-report-export-request.dto.js';
import { SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-security-report-overview-response.dto.js';
import {
  SuperadminAnalyticsSecurityReportsService,
  type SecurityAnalyticsExportResult,
  type SecurityAnalyticsReportOverview,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

/**
 * Command controller for security analytics report queries and exports.
 * Intent: Handle validated POST report queries and awaited export commands with idempotency protection.
 * Edge Cases: Rejects unknown payload fields via SuperadminValidationPipe.
 * Side Effects: Enforces Idempotency-Key header via SuperadminIdempotencyInterceptor.
 * AI Notes: Thin HTTP boundary only (Rule 48).
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-security-reports')
@Controller([
  `api/v1/${SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX}`,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX,
])
export class SuperadminAnalyticsSecurityReportsCommandController {
  constructor(private readonly service: SuperadminAnalyticsSecurityReportsService) {}

  /**
   * @description Executes a parameterized security analytics overview query via POST.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param body - Validated filter DTO.
   * @returns Promise resolving to SecurityAnalyticsReportOverview.
   */
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-security-reports (overview)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Computed security analytics overview',
    type: SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter body or missing Idempotency-Key' })
  @Post('overview')
  async queryOverview(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminAnalyticsSecurityReportsFilterDto,
  ): Promise<SecurityAnalyticsReportOverview> {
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
   * @description Generates an awaited security analytics report export payload.
   * @param req - Authenticated HTTP request carrying verified actor claims.
   * @param body - Validated export request DTO.
   * @returns Promise resolving to SecurityAnalyticsExportResult.
   */
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-security-reports (export)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Exported security analytics report snapshot',
    type: SuperadminAnalyticsSecurityReportsCommandResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export body or missing Idempotency-Key' })
  @Post('export')
  async exportReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto,
  ): Promise<SecurityAnalyticsExportResult> {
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
