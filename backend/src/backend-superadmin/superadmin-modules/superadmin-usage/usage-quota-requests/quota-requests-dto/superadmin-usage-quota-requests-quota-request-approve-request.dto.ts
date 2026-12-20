// RESPONSIBILITY: Request/response contract for usage-quota-requests (quota request approve request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestApproveService -> SuperadminUsageQuotaRequestsQuotaRequestApproveRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min, MinLength } from 'class-validator';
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
  @IsString()
  @MinLength(1)
  declare requestId: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  declare approvedLimit: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  addonFeeMonthlyInr: number = 0;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reviewNotes?: string;
}
