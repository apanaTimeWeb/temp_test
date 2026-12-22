// RESPONSIBILITY: HTTP query boundary of analytics-usage-reports: serves GET /superadmin/analytics/usage-reports and /overview with DTO validation and PII-free ?format=rag support (Rule 48, Rule 117).
// FLOW: HTTP request -> Guards -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsQueryController -> SuperadminAnalyticsUsageReportsService

import { Controller, Get, HttpStatus, Query, Req, Res, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTE_PREFIX,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_VERSIONED_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.js';
import { SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.js';
import { SuperadminAnalyticsUsageReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-mappers/superadmin-analytics-usage-reports-rag.mapper.js';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

import type { UsageReportOverviewResult } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

interface HttpHeaderSetter {
  setHeader(name: string, value: string): void;
}

interface UsageReportsHttpRequest {
  user?: Record<string, unknown>;
  headers?: Record<string, string | undefined>;
}

/**
 * Thin query controller serving usage analytics reports and PII-free `?format=rag` markdown.
 */
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - analytics-usage-reports')
@Controller([
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_VERSIONED_ROUTE_PREFIX,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTE_PREFIX,
])
export class SuperadminAnalyticsUsageReportsQueryController {
  constructor(private readonly service: SuperadminAnalyticsUsageReportsService) {}

  @ApiOperation({ summary: 'GET analytics-usage-reports (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usage analytics report overview (or markdown when ?format=rag).',
    type: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async getReport(
    @Req() req: UsageReportsHttpRequest,
    @Query() filter: SuperadminAnalyticsUsageReportsFilterDto,
    @Res({ passthrough: true }) res?: HttpHeaderSetter,
  ): Promise<UsageReportOverviewResult | string> {
    return this.resolveReport(req, filter, res);
  }

  @ApiOperation({ summary: 'GET analytics-usage-reports (overview)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usage analytics report overview (or markdown when ?format=rag).',
    type: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get('overview')
  async getOverview(
    @Req() req: UsageReportsHttpRequest,
    @Query() filter: SuperadminAnalyticsUsageReportsFilterDto,
    @Res({ passthrough: true }) res?: HttpHeaderSetter,
  ): Promise<UsageReportOverviewResult | string> {
    return this.resolveReport(req, filter, res);
  }

  private async resolveReport(
    req: UsageReportsHttpRequest,
    filter: SuperadminAnalyticsUsageReportsFilterDto,
    res?: HttpHeaderSetter,
  ): Promise<UsageReportOverviewResult | string> {
    const report = await this.service.getReport(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminAnalyticsUsageReportsRagMapper.toRagDocument(report).document;
    }
    return report;
  }
}
