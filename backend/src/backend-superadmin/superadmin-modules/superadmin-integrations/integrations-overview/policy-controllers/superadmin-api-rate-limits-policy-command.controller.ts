// RESPONSIBILITY: HTTP command boundary of api-rate-limits-policy: serves PUT /superadmin/api-rate-limits/policy with DTO validation and idempotency.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminApiRateLimitsPolicyCommandController

import { Body, Controller, HttpStatus, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_API_RATE_LIMITS_POLICY_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-constants/superadmin-api-rate-limits-policy-constants.js';
import { SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-dto/superadmin-api-rate-limits-policy-rate-limit-policy-response.dto.js';
import { SuperadminApiRateLimitsPolicyRateLimitUpdateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-dto/superadmin-api-rate-limits-policy-rate-limit-update-request.dto.js';
import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-services/superadmin-api-rate-limits-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiTags('Superadmin - api-rate-limits-policy')
@Controller([...SUPERADMIN_API_RATE_LIMITS_POLICY_ROUTE_PREFIXES])
export class SuperadminApiRateLimitsPolicyCommandController {
  constructor(private readonly service: SuperadminApiRateLimitsPolicyService) {}

  @ApiOperation({ summary: 'PUT api-rate-limits-policy (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Updated API rate-limit policy.',
    type: SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid rate-limit policy payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Put()
  async upsert(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminApiRateLimitsPolicyRateLimitUpdateRequestDto,
  ): Promise<SuperadminApiRateLimitsPolicyRateLimitPolicyResponseDto> {
    return this.service.upsert(resolveVerifiedSuperadminActor(req), body);
  }
}
