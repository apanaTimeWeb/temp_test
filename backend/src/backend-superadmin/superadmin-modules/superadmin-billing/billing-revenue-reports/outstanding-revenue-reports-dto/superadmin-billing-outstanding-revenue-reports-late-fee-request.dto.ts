// RESPONSIBILITY: Request DTO for applying a late fee penalty to an overdue billing invoice.
// FLOW: SuperadminBillingOutstandingRevenueReportsCommandController -> SuperadminBillingOutstandingRevenueReportsCommandService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { z } from 'zod';

export const SuperadminBillingOutstandingRevenueReportsLateFeeSchema = z
  .object({
    invoiceId: z.string().trim().min(1),
    feeAmountInr: z.coerce.number().min(1).max(100000).default(500),
    expectedRevision: z.coerce.number().int().min(0).optional(),
  })
  .strict();

export class SuperadminBillingOutstandingRevenueReportsLateFeeRequestDto {
  @ApiProperty({ description: 'Invoice ID or UUID to apply the late fee penalty to.' })
  @IsString()
  @MinLength(1)
  invoiceId!: string;

  @ApiPropertyOptional({ description: 'Late fee amount in INR (default 500).', default: 500 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100000)
  feeAmountInr?: number;

  @ApiPropertyOptional({ description: 'Optional optimistic lock revision.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  expectedRevision?: number;
}
