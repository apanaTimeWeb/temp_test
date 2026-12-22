// RESPONSIBILITY: Command controller for analytics platform reports POST query and audited export (Rule 48, Rule 103).
// FLOW: HTTP POST -> SuperadminValidationPipe -> SuperadminIdempotencyInterceptor -> SuperadminAnalyticsPlatformReportsCommandController -> Service -> ResponseInterceptor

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
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-command-response.dto.js';
import { SuperadminAnalyticsPlatformReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-filter.dto.js';
import { SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-platform-report-export-request.dto.js';
import { SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-platform-report-overview-response.dto.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

import type {
  PlatformAnalyticsExportResult,
  PlatformAnalyticsReportOverview,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

/**
 * Command controller for platform analytics report queries and exports.
 * AI Notes: Thin HTTP command boundary only (Rule 48).
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-platform-reports')
@Controller([
  `api/v1/${SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX}`,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX,
])
export class SuperadminAnalyticsPlatformReportsCommandController {
  constructor(private readonly service: SuperadminAnalyticsPlatformReportsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-platform-reports query' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Computed platform analytics report',
    type: SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter body or missing Idempotency-Key' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch' })
  @Post()
  async queryReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() body: SuperadminAnalyticsPlatformReportsFilterDto,
  ): Promise<PlatformAnalyticsReportOverview> {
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

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-platform-reports export' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Exported platform analytics report snapshot',
    type: SuperadminAnalyticsPlatformReportsCommandResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export body or missing Idempotency-Key' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key payload mismatch' })
  @Post('export')
  async exportReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() body: SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto,
  ): Promise<PlatformAnalyticsExportResult> {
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
