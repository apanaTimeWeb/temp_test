// RESPONSIBILITY: Request/response contract for usage-quota-requests (quota request list response).
// FLOW: Query Service | Mappers -> SuperadminUsageQuotaRequestsQuotaRequestListResponseDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
  QuotaRequestRecord,
  QuotaRequestsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

export class SuperadminUsageQuotaRequestsQuotaRequestListResponseDto {
  @ApiProperty()
  declare items: readonly QuotaRequestRecord[];
  @ApiProperty()
  declare total: number;
  @ApiPropertyOptional()
  page?: number;
  @ApiPropertyOptional()
  limit?: number;
  @ApiProperty()
  declare summary: QuotaRequestsKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
