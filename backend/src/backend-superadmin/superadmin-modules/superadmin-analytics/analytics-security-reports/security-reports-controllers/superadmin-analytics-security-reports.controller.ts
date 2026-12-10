// RESPONSIBILITY: HTTP boundary of analytics-security-reports: serves GET /superadmin/analytics/security-reports, GET /superadmin/analytics/security-reports/overview; verifies the actor via guards and delegates to SuperadminAnalyticsSecurityReportsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminAnalyticsSecurityReportsController -> SuperadminAnalyticsSecurityReportsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - analytics-security-reports')
@Controller(['superadmin/analytics/security-reports', 'api/v1/superadmin/analytics/security-reports'])
export class SuperadminAnalyticsSecurityReportsController {
  constructor(private readonly service: SuperadminAnalyticsSecurityReportsService) {}

  @ApiOperation({ summary: 'GET analytics-security-reports (root)' })
  @Get()
  getReport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET analytics-security-reports (overview)' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }
}
