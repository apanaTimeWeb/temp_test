import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

@Controller('superadmin/security/threats')
export class SuperadminSecurityThreatsQueryController {
  constructor(private readonly service: SuperadminSecurityThreatsService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.threats.view', 'superadmin.security.threats.create'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/security/threats')
export class SuperadminSecurityThreatsCommandController {
  constructor(private readonly service: SuperadminSecurityThreatsService) {}

  @Post()
  report(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.report(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.threats.view', 'superadmin.security.threats.create'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
