// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-outstanding-revenue-reports-response.mapper.ts.
import { Injectable } from '@nestjs/common';
import { computeOutstandingRevenueProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-domain/superadmin-billing-outstanding-revenue-reports-read-model.domain.js';
import type { SuperadminBillingOutstandingRevenueReportsProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-projection-response.dto.js';
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

@Injectable()
export class SuperadminBillingOutstandingRevenueReportsResponseMapper {
  toProjectionResponse(
    items: readonly OutstandingRevenueBucketRecord[],
  ): SuperadminBillingOutstandingRevenueReportsProjectionResponseDto {
    return {
      projection: computeOutstandingRevenueProjection(items),
      generatedAt: new Date().toISOString(),
    };
  }
}
