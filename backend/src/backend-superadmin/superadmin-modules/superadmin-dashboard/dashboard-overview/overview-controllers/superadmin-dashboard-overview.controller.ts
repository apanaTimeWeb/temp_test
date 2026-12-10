// RESPONSIBILITY: HTTP boundary of dashboard-overview: serves GET /superadmin/dashboard/overview; verifies the actor via guards and delegates to SuperadminDashboardOverviewService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminDashboardOverviewController -> SuperadminDashboardOverviewService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - dashboard-overview')
@Controller(['superadmin/dashboard/overview', 'api/v1/superadmin/dashboard/overview'])
export class SuperadminDashboardOverviewController {
  constructor(private readonly service: SuperadminDashboardOverviewService) {}

  @ApiOperation({ summary: 'GET dashboard-overview (root)' })
  @Get()
  getOverview(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: 'json' | 'rag',
  ) {
    
    return this.service.getOverview(
      resolveVerifiedSuperadminActor(req),
      format,
    );
  }
}
