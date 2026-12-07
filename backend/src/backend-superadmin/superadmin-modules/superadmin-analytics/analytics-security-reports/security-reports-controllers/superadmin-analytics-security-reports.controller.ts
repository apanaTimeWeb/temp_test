import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminAnalyticsSecurityReportsService } from '../security-reports-services/superadmin-analytics-security-reports.service.ts';

@Controller('superadmin/analytics/security-reports')
export class SuperadminAnalyticsSecurityReportsController {
  constructor(private readonly service: SuperadminAnalyticsSecurityReportsService) {}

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
