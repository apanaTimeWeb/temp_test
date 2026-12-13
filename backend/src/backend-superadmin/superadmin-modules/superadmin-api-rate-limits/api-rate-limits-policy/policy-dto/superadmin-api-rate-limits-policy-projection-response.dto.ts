// RESPONSIBILITY: OpenAPI response DTO for listing superadmin API rate-limit policies.
// FLOW: SuperadminApiRateLimitsPolicyService.list -> SuperadminApiRateLimitsPolicyProjectionResponseDto

import { ApiProperty } from '@nestjs/swagger';

import { SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-dto/superadmin-api-rate-limits-policy-rate-limit-policy-response.dto.js';

/**
 * List response payload for superadmin API rate-limit policies.
 */
export class SuperadminApiRateLimitsPolicyProjectionResponseDto {
  @ApiProperty({ description: 'Total matching rate-limit policies.', example: 1 })
  total!: number;

  @ApiProperty({
    description: 'Matching rate-limit policy records.',
    type: [SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto],
  })
  items!: SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto[];
}
