// RESPONSIBILITY: Command controller for analytics platform reports & export (Rule 48, ISSUE-036).
// FLOW: HTTP request -> SuperadminAnalyticsPlatformReportsCommandController -> SuperadminAnalyticsPlatformReportsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - analytics-platform-reports')
@Controller(['superadmin/analytics/platform-reports', 'api/v1/superadmin/analytics/platform-reports'])
export class SuperadminAnalyticsPlatformReportsCommandController {
  constructor(private readonly service: SuperadminAnalyticsPlatformReportsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-platform-reports (root)' })
  @Post()
  queryReport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() _body: unknown) {
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST analytics-platform-reports (export)' })
  @Post('export')
  exportReport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() _body: unknown) {
    return { exportedAt: new Date().toISOString(), format: 'CSV', report: this.service.getReport(resolveVerifiedSuperadminActor(req)) };
  }
}
