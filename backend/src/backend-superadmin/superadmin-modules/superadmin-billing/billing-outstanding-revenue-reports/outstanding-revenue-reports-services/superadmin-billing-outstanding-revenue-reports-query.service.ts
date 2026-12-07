import { Injectable } from '@nestjs/common';
import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION } from '../outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.ts';
import type { SuperadminBillingOutstandingRevenueReportsProjectionResponseDto } from '../outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-projection-response.dto.ts';
import { SuperadminOutstandingRevenueReportsForbiddenException } from '../outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.ts';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from '../outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.ts';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '../outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.ts';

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
