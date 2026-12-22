// RESPONSIBILITY: Request/response contract for usage-quota-requests (quota request reject request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestRejectService -> SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto

import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { z } from 'zod';

export const SuperadminUsageQuotaRequestRejectSchema = z
  .object({
    requestId: z.string().trim().min(1),
    rejectionReason: z.string().trim().min(5).max(500),
  })
  .strict();

export class SuperadminUsageQuotaRequestsQuotaRequestRejectRequestDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  declare requestId: string;

  @ApiProperty({ minLength: 5, maxLength: 500 })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  declare rejectionReason: string;
}
