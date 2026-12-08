import { Controller, Get, Headers } from '@nestjs/common';
import {
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION,
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminBillingOutstandingRevenueReportsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-query.service.js';

@Controller(SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX)
export class SuperadminBillingOutstandingRevenueReportsQueryController {
  constructor(
    private readonly queryService: SuperadminBillingOutstandingRevenueReportsQueryService,
  ) {}

  @Get()
  getProjection(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION];
    return this.queryService.execute({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
