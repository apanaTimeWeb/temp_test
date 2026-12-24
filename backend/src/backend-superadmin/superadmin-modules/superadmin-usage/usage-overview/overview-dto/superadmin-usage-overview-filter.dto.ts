// RESPONSIBILITY: Request/response contract for usage-overview (filter); validated at the HTTP/service boundary.
// FLOW: QueryController -> UsageListQueryService -> SuperadminUsageOverviewFilterSchema / DTO

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_USAGE_OVERAGE_POLICIES } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';

const SEVERITIES = ['ALL', 'NORMAL', 'WARNING_80', 'CRITICAL_90', 'EXCEEDED_100'] as const;

export const SuperadminUsageOverviewFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  planTier: z.string().trim().max(60).optional(),
  severity: z.enum(SEVERITIES).optional(),
  overagePolicy: z.enum([...SUPERADMIN_USAGE_OVERAGE_POLICIES, 'ALL']).optional(),
  hasPendingRequest: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  format: z.enum(['json', 'rag']).optional(),
}).strict();

export class SuperadminUsageOverviewFilterDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  planTier?: string;

  @ApiPropertyOptional({ enum: SEVERITIES })
  @IsOptional()
  @IsIn(SEVERITIES)
  severity?: (typeof SEVERITIES)[number];

  @ApiPropertyOptional({ enum: [...SUPERADMIN_USAGE_OVERAGE_POLICIES, 'ALL'] })
  @IsOptional()
  @IsIn([...SUPERADMIN_USAGE_OVERAGE_POLICIES, 'ALL'])
  overagePolicy?: (typeof SUPERADMIN_USAGE_OVERAGE_POLICIES)[number] | 'ALL';

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasPendingRequest?: boolean;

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
