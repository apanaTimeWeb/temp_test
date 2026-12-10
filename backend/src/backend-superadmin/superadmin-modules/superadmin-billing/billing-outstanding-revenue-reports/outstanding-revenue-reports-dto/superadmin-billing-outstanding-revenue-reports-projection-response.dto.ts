// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-outstanding-revenue-reports-projection-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type { OutstandingRevenueProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export class SuperadminBillingOutstandingRevenueReportsProjectionResponseDto {
  @ApiProperty()
  declare projection: OutstandingRevenueProjection;
  @ApiProperty()
  declare generatedAt: string;
}
