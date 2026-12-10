// RESPONSIBILITY: HTTP boundary of security-password-policy: serves PUT /superadmin/security/password-policy; verifies the actor via guards and delegates to SuperadminSecurityPasswordPolicyService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityPasswordPolicyCommandController -> SuperadminSecurityPasswordPolicyService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {Body, Controller, Get, Put, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - security-password-policy')
@Controller(['superadmin/security/password-policy', 'api/v1/superadmin/security/password-policy'])
@UseInterceptors(SuperadminIdempotencyInterceptor)
export class SuperadminSecurityPasswordPolicyCommandController {
  constructor(private readonly service: SuperadminSecurityPasswordPolicyService) {}

  @ApiOperation({ summary: 'PUT security-password-policy (root)' })
  @Put()
  updatePolicy(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.updatePolicy(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
