// RESPONSIBILITY: HTTP boundary of api-rate-limits-policy: serves PUT /superadmin/api-rate-limits/policy; verifies the actor via guards and delegates to SuperadminApiRateLimitsPolicyService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminApiRateLimitsPolicyCommandController -> SuperadminApiRateLimitsPolicyService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {Body, Controller, Get, Put, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-services/superadmin-api-rate-limits-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - api-rate-limits-policy')
@Controller(['superadmin/api-rate-limits/policy', 'api/v1/superadmin/api-rate-limits/policy', 'superadmin/integrations/rate-limits', 'api/v1/superadmin/integrations/rate-limits'])
@UseInterceptors(SuperadminIdempotencyInterceptor)
export class SuperadminApiRateLimitsPolicyCommandController {
  constructor(private readonly service: SuperadminApiRateLimitsPolicyService) {}

  @ApiOperation({ summary: 'PUT api-rate-limits-policy (root)' })
  @Put()
  upsert(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
