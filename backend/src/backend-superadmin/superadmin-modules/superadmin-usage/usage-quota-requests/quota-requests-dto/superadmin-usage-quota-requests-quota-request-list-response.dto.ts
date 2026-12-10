// RESPONSIBILITY: Request/response contract for usage-quota-requests (quota request list response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestListQueryService | SuperadminUsageQuotaRequestsRagMapper | SuperadminUsageQuotaRequestsResponseMapper -> SuperadminUsageQuotaRequestsQuotaRequestListResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type {
  QuotaRequestRecord,
  QuotaRequestsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

export class SuperadminUsageQuotaRequestsQuotaRequestListResponseDto {
  @ApiProperty()
  declare items: readonly QuotaRequestRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare summary: QuotaRequestsKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
