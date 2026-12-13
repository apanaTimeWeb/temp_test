// RESPONSIBILITY: Request DTO for upserting a superadmin API rate-limit policy.
// FLOW: HTTP PUT -> SuperadminValidationPipe -> SuperadminApiRateLimitsPolicyRateLimitUpdateRequestDto

import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, Max, Min } from 'class-validator';

import {
  SUPERADMIN_API_RATE_LIMITS_PLAN_CODES,
  type SuperadminApiRateLimitPlanCode,
} from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-constants/superadmin-api-rate-limits-policy-constants.js';

/**
 * Request body DTO for upserting an API rate-limit policy by plan code.
 */
export class SuperadminApiRateLimitsPolicyRateLimitUpdateRequestDto {
  @ApiProperty({
    description: 'Target subscription plan code.',
    enum: SUPERADMIN_API_RATE_LIMITS_PLAN_CODES,
    example: 'ENTERPRISE',
  })
  @IsIn(SUPERADMIN_API_RATE_LIMITS_PLAN_CODES)
  planCode!: SuperadminApiRateLimitPlanCode;

  @ApiProperty({ description: 'Sustained requests per minute limit (10..100000).', example: 5000 })
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(100000)
  requestsPerMinute!: number;

  @ApiProperty({ description: 'Burst requests limit (10..200000).', example: 10000 })
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(200000)
  burstLimit!: number;
}
