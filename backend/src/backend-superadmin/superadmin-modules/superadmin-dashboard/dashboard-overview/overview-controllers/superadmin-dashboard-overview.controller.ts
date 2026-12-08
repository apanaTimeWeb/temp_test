// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Headers, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller('superadmin/dashboard/overview')
export class SuperadminDashboardOverviewController {
  constructor(private readonly service: SuperadminDashboardOverviewService) {}

  @Get()
  getOverview(
    @Headers() headers: Record<string, string | undefined>,
    @Query('format') format?: 'json' | 'rag',
  ) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.dashboard.overview.view'];
    return this.service.getOverview(
      {
        actorId: headers['x-actor-id'] ?? 'superadmin-system',
        roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
        permissions,
      },
      format,
    );
  }
}
