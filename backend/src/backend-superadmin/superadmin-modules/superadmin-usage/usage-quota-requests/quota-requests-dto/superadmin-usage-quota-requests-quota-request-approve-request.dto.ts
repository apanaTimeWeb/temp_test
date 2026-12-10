// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-quota-requests-quota-request-approve-request.dto.ts.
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
