// RESPONSIBILITY: Request/response contract for usage-quota-requests (quota request approve request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestApproveService -> SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminUsageQuotaRequestApproveSchema = z
  .object({
    requestId: z.string().trim().min(1),
    approvedLimit: z.coerce.number().int().positive(),
    addonFeeMonthlyInr: z.coerce.number().min(0).default(0),
    reviewNotes: z.string().trim().max(500).optional(),
  })
  .strict();

export class SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto {
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare approvedLimit: number;
  addonFeeMonthlyInr = 0;
  @ApiPropertyOptional()
  reviewNotes?: string;
}
