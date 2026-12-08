import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

@Controller('superadmin/analytics/usage-reports')
export class SuperadminAnalyticsUsageReportsController {
  constructor(private readonly service: SuperadminAnalyticsUsageReportsService) {}

  @Get()
  getReport(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.analytics.view'];
    return this.service.getReport({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
