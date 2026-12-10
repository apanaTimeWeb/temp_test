// RESPONSIBILITY: Superadmin HTTP controller for superadmin-analytics-platform-reports.controller.
import { ApiOperation, ApiTags } from '@nestjs/swagger';
// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - analytics-platform-reports')
@Controller(['superadmin/analytics/platform-reports', 'api/v1/superadmin/analytics/platform-reports'])
export class SuperadminAnalyticsPlatformReportsController {
  constructor(private readonly service: SuperadminAnalyticsPlatformReportsService) {}

  @ApiOperation({ summary: 'GET analytics-platform-reports (root)' })
  @Get()
  getReport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }
}
