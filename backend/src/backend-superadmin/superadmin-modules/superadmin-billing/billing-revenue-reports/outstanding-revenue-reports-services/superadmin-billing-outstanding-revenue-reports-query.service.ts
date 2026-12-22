// RESPONSIBILITY: Application service for billing-outstanding-revenue-reports (query): orchestrates SuperadminBillingOutstandingRevenueReportsReadRepository and SuperadminBillingOutstandingRevenueReportsResponseMapper.
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryController -> SuperadminBillingOutstandingRevenueReportsQueryService -> SuperadminBillingOutstandingRevenueReportsReadRepository | SuperadminBillingOutstandingRevenueReportsResponseMapper

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { addAmountsExact } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-domain/superadmin-billing-outstanding-revenue-reports-read-model.domain.js';
import type { SuperadminBillingOutstandingRevenueReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-filter.dto.js';
import type { SuperadminBillingOutstandingRevenueReportsProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-projection-response.dto.js';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.js';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';

/**
 * Query service for superadmin outstanding revenue aging projections.
 */
@Injectable()
export class SuperadminBillingOutstandingRevenueReportsQueryService {
  constructor(
    private readonly repository: SuperadminBillingOutstandingRevenueReportsReadRepository,
    private readonly responseMapper: SuperadminBillingOutstandingRevenueReportsResponseMapper,
  ) {}

  /**
   * Computes outstanding revenue aging buckets matching optional agingBucket/status filters.
   */
  async execute(
    actor: {
      actorId: string;
      roleId: string;
      permissions: readonly string[];
    },
    filter?: Pick<SuperadminBillingOutstandingRevenueReportsFilterDto, 'agingBucket' | 'status'>,
  ): Promise<SuperadminBillingOutstandingRevenueReportsProjectionResponseDto> {
    assertSuperadminActor(actor, SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION, 'BILLING.OUTSTANDING_REPORTS.FORBIDDEN');
    const rawItems = await this.repository.listOutstanding();
    const filtered = rawItems.filter(
      (item) =>
        (!filter?.agingBucket || item.agingBucket === filter.agingBucket) &&
        (!filter?.status || item.status === filter.status),
    );
    const mapped = this.responseMapper.toProjectionResponse(filtered);
    const collected =
      typeof this.repository.getCollectedRevenueSummary === 'function'
        ? await this.repository.getCollectedRevenueSummary()
        : { monthlyCollectionsInr: 0, annualRevenueInr: 0, annualGstInr: 0 };

    const overdue0To30Count = filtered.filter((i) => i.agingBucket === '0-7d' || i.agingBucket === '8-30d').length;
    const overdue31PlusCount = filtered.filter((i) => i.agingBucket === '31-60d' || i.agingBucket === '60+d').length;

    return {
      ...mapped,
      kpis: {
        ...collected,
        overdue0To30Inr: addAmountsExact(mapped.projection.bucket0To7Days, mapped.projection.bucket8To30Days),
        overdue0To30Count,
        overdue31PlusInr: addAmountsExact(mapped.projection.bucket31To60Days, mapped.projection.bucket60PlusDays),
        overdue31PlusCount,
      },
    };
  }
}
