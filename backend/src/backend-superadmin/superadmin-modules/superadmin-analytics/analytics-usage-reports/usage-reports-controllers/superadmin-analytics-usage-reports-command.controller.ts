// RESPONSIBILITY: Command controller for analytics usage reports & export with DTO validation, idempotency, and awaited export execution.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsCommandController

import { Body, Controller, HttpStatus, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTE_PREFIX,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_VERSIONED_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-command-response.dto.js';
import { SuperadminAnalyticsUsageReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.js';
import { SuperadminAnalyticsUsageReportsUsageReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-export-request.dto.js';
import { SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.js';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-usage-reports')
@Controller([
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTE_PREFIX,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_VERSIONED_ROUTE_PREFIX,
])
export class SuperadminAnalyticsUsageReportsCommandController {
  constructor(private readonly service: SuperadminAnalyticsUsageReportsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-usage-reports (overview)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usage analytics overview metrics.',
    type: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('overview')
  async queryOverview(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminAnalyticsUsageReportsFilterDto,
  ): Promise<SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto> {
    return this.service.getReport(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-usage-reports (export)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usage analytics export payload.',
    type: SuperadminAnalyticsUsageReportsCommandResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export request payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('export')
  async exportReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminAnalyticsUsageReportsUsageReportExportRequestDto,
  ): Promise<SuperadminAnalyticsUsageReportsCommandResponseDto> {
    return this.service.exportReport(resolveVerifiedSuperadminActor(req), body);
  }
}
