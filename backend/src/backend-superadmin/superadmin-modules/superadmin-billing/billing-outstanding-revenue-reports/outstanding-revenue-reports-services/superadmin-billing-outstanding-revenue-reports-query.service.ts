// RESPONSIBILITY: Application service for billing-outstanding-revenue-reports (query): orchestrates SuperadminBillingOutstandingRevenueReportsReadRepository, SuperadminBillingOutstandingRevenueReportsResponseMapper; owns no SQL (Rule 7).
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryController -> SuperadminBillingOutstandingRevenueReportsQueryService -> SuperadminBillingOutstandingRevenueReportsReadRepository | SuperadminBillingOutstandingRevenueReportsResponseMapper

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminOutstandingRevenueReportsForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.js';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';

import type { SuperadminBillingOutstandingRevenueReportsProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-projection-response.dto.js';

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
    assertSuperadminActor(actor, SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION, 'BILLING.OUTSTANDING_REPORTS.FORBIDDEN');
    const items = await this.repository.listOutstanding();
    return this.responseMapper.toProjectionResponse(items);
  }
}
