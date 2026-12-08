import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

@Controller('superadmin/analytics/billing-reports')
export class SuperadminAnalyticsBillingReportsController {
  constructor(private readonly service: SuperadminAnalyticsBillingReportsService) {}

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
