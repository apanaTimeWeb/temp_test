import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

@Controller('superadmin/security/ip-firewall')
export class SuperadminSecurityIpFirewallQueryController {
  constructor(private readonly service: SuperadminSecurityIpFirewallService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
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

@Controller('superadmin/security/ip-firewall')
export class SuperadminSecurityIpFirewallCommandController {
  constructor(private readonly service: SuperadminSecurityIpFirewallService) {}

  @Post()
  add(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.addRule(this.extractActor(headers), body);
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
