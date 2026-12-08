// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Headers, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller('superadmin/security/ip-firewall')
export class SuperadminSecurityIpFirewallQueryController {
  constructor(private readonly service: SuperadminSecurityIpFirewallService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>,
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.listRules(this.extractActor(headers))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.listRules(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.ip_firewall.view', 'superadmin.security.ip_firewall.manage'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
