// RESPONSIBILITY: HTTP boundary of security-password-policy: serves GET /superadmin/security/password-policy; verifies the actor via guards and delegates to SuperadminSecurityPasswordPolicyService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityPasswordPolicyQueryController -> SuperadminSecurityPasswordPolicyService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - security-password-policy')
@Controller(['superadmin/security/password-policy', 'api/v1/superadmin/security/password-policy'])
export class SuperadminSecurityPasswordPolicyQueryController {
  constructor(private readonly service: SuperadminSecurityPasswordPolicyService) {}

  @ApiOperation({ summary: 'GET security-password-policy (root)' })
  @Get()
  getPolicy(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.getPolicy(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.getPolicy(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
