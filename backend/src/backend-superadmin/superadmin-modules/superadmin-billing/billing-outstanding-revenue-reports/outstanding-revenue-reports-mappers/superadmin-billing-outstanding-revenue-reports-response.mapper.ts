import { Injectable } from '@nestjs/common';
import { computeOutstandingRevenueProjection } from '../outstanding-revenue-reports-domain/superadmin-billing-outstanding-revenue-reports-read-model.domain.ts';
import type { SuperadminBillingOutstandingRevenueReportsProjectionResponseDto } from '../outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-projection-response.dto.ts';
import type { OutstandingRevenueBucketRecord } from '../outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.ts';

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
