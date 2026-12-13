// RESPONSIBILITY: Query filter DTO for listing superadmin API rate-limit policies.
// FLOW: HTTP GET -> SuperadminValidationPipe -> SuperadminApiRateLimitsPolicyFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

import {
  SUPERADMIN_API_RATE_LIMITS_PLAN_CODES,
  type SuperadminApiRateLimitPlanCode,
} from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-constants/superadmin-api-rate-limits-policy-constants.js';

/**
 * Query filter DTO for listing API rate-limit policies.
 */
export class SuperadminApiRateLimitsPolicyFilterDto {
  @ApiPropertyOptional({
    description: 'Filter policies by subscription plan code.',
    enum: SUPERADMIN_API_RATE_LIMITS_PLAN_CODES,
    example: 'ENTERPRISE',
  })
  @IsOptional()
  @IsIn(SUPERADMIN_API_RATE_LIMITS_PLAN_CODES)
  planCode?: SuperadminApiRateLimitPlanCode;

  @ApiPropertyOptional({
    description: 'Optional response format selector (e.g. rag for markdown projection).',
    enum: ['json', 'rag'],
    example: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
