// RESPONSIBILITY: HTTP boundary of security-login-security: serves GET /superadmin/security/login-security; verifies the actor via guards and delegates to SuperadminSecurityLoginSecurityService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityLoginSecurityQueryController -> SuperadminSecurityLoginSecurityService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - security-login-security')
@Controller(['superadmin/security/login-security', 'api/v1/superadmin/security/login-security'])
export class SuperadminSecurityLoginSecurityQueryController {
  constructor(private readonly service: SuperadminSecurityLoginSecurityService) {}

  @ApiOperation({ summary: 'GET security-login-security (root)' })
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
