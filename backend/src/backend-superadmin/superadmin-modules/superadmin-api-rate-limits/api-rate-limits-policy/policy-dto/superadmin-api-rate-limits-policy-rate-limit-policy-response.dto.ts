// RESPONSIBILITY: OpenAPI response DTO for a single API rate-limit policy record.
// FLOW: SuperadminApiRateLimitsPolicyService -> SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto

import { ApiProperty } from '@nestjs/swagger';

import {
  SUPERADMIN_API_RATE_LIMITS_PLAN_CODES,
  type SuperadminApiRateLimitPlanCode,
} from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-constants/superadmin-api-rate-limits-policy-constants.js';

/**
 * Rate-limit policy record returned by upsert and list endpoints.
 */
export class SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto {
  @ApiProperty({ enum: SUPERADMIN_API_RATE_LIMITS_PLAN_CODES, example: 'ENTERPRISE' })
  planCode!: SuperadminApiRateLimitPlanCode | string;

  @ApiProperty({ example: 5000 })
  requestsPerMinute!: number;

  @ApiProperty({ example: 10000 })
  burstLimit!: number;

  @ApiProperty({ example: '2026-12-13T10:00:00.000Z' })
  updatedAt!: string;
}
