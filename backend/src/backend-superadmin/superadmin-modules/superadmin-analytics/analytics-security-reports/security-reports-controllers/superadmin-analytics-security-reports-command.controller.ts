// RESPONSIBILITY: Command controller for analytics security reports & export (Rule 48, ISSUE-036).
// FLOW: HTTP request -> SuperadminAnalyticsSecurityReportsCommandController -> SuperadminAnalyticsSecurityReportsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - analytics-security-reports')
@Controller(['superadmin/analytics/security-reports', 'api/v1/superadmin/analytics/security-reports'])
export class SuperadminAnalyticsSecurityReportsCommandController {
  constructor(private readonly service: SuperadminAnalyticsSecurityReportsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-security-reports (overview)' })
  @Post('overview')
  queryOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() _body: unknown) {
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-security-reports (export)' })
  @Post('export')
  exportReport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() _body: unknown) {
    return { exportedAt: new Date().toISOString(), format: 'CSV', report: this.service.getReport(resolveVerifiedSuperadminActor(req)) };
  }
}
