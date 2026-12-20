// RESPONSIBILITY: Query & response contract for usage-quota-requests list endpoints (bounded pagination, format filter, response DTO).
// FLOW: Query Controller / Service | Mappers -> SuperadminUsageQuotaRequestsQuotaRequestListResponseDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { z } from 'zod';

import type {
  QuotaRequestRecord,
  QuotaRequestsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

export const SuperadminUsageQuotaRequestsListQuerySchema = z
  .object({
    status: z.string().trim().max(40).optional(),
    resourceType: z.string().trim().max(40).optional(),
    search: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    format: z.enum(['json', 'rag']).optional(),
  })
  .strict();

export class SuperadminUsageQuotaRequestsListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  resourceType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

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
