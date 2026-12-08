import { Controller, Get, Headers, Query } from '@nestjs/common';
import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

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
