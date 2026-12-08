// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import type { SuperadminBillingOutstandingRevenueReportsProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-projection-response.dto.js';
import { SuperadminOutstandingRevenueReportsForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.js';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';

/**
 * superadmin-billing-outstanding-revenue-reports-query.service implementation.
 */
@Injectable()
export class SuperadminBillingOutstandingRevenueReportsQueryService {
  constructor(
    private readonly repository: SuperadminBillingOutstandingRevenueReportsReadRepository,
    private readonly responseMapper: SuperadminBillingOutstandingRevenueReportsResponseMapper,
  ) {}

  async execute(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): Promise<SuperadminBillingOutstandingRevenueReportsProjectionResponseDto> {
    if (
      !actor?.actorId ||
      (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') ||
      !actor.permissions.includes(SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION)
    ) {
      throw new SuperadminOutstandingRevenueReportsForbiddenException();
    }
    const items = await this.repository.listOutstanding();
    return this.responseMapper.toProjectionResponse(items);
  }
}
