// RESPONSIBILITY: HTTP boundary of security-ip-firewall: serves GET /superadmin/security/ip-firewall; verifies the actor via guards and delegates to SuperadminSecurityIpFirewallService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityIpFirewallQueryController -> SuperadminSecurityIpFirewallService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - security-ip-firewall')
@Controller(['superadmin/security/ip-firewall', 'api/v1/superadmin/security/ip-firewall'])
export class SuperadminSecurityIpFirewallQueryController {
  constructor(private readonly service: SuperadminSecurityIpFirewallService) {}

  @ApiOperation({ summary: 'GET security-ip-firewall (root)' })
  @Get()
  list(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.listRules(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.listRules(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
