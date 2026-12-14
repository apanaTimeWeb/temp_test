// RESPONSIBILITY: HTTP query boundary of analytics-usage-reports: serves GET /superadmin/analytics/usage-reports and GET /superadmin/analytics/usage-reports/overview with DTO validation and ?format=rag support.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsController -> SuperadminAnalyticsUsageReportsService

import { Controller, Get, HttpStatus, Query, Req, Res, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTE_PREFIX,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_VERSIONED_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.js';
import { SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.js';
import { SuperadminAnalyticsUsageReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-mappers/superadmin-analytics-usage-reports-rag.mapper.js';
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
export class SuperadminAnalyticsUsageReportsController {
  constructor(private readonly service: SuperadminAnalyticsUsageReportsService) {}

  @ApiOperation({ summary: 'GET analytics-usage-reports (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usage analytics report overview (or markdown when ?format=rag).',
    type: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async getReport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() filter: SuperadminAnalyticsUsageReportsFilterDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto | string> {
    const report = await this.service.getReport(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminAnalyticsUsageReportsRagMapper.toRagDocument(report);
    }
    return report;
  }

  @ApiOperation({ summary: 'GET analytics-usage-reports (overview)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usage analytics report overview (or markdown when ?format=rag).',
    type: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get('overview')
  async getOverview(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() filter: SuperadminAnalyticsUsageReportsFilterDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto | string> {
    const report = await this.service.getReport(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminAnalyticsUsageReportsRagMapper.toRagDocument(report);
    }
    return report;
  }
}
