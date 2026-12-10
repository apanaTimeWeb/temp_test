// RESPONSIBILITY: HTTP boundary of analytics-usage-reports: serves GET /superadmin/analytics/usage-reports, GET /superadmin/analytics/usage-reports/overview; verifies the actor via guards and delegates to SuperadminAnalyticsUsageReportsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminAnalyticsUsageReportsController -> SuperadminAnalyticsUsageReportsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - analytics-usage-reports')
@Controller(['superadmin/analytics/usage-reports', 'api/v1/superadmin/analytics/usage-reports'])
export class SuperadminAnalyticsUsageReportsController {
  constructor(private readonly service: SuperadminAnalyticsUsageReportsService) {}

  @ApiOperation({ summary: 'GET analytics-usage-reports (root)' })
  @Get()
  getReport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET analytics-usage-reports (overview)' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }
}
