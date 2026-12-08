import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

@Controller('superadmin/security/mfa')
export class SuperadminSecurityMfaQueryController {
  constructor(private readonly service: SuperadminSecurityMfaService) {}

  @Get()
  getPolicy(@Headers() headers: Record<string, string | undefined>) {
    return this.service.getPolicy(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.mfa.view', 'superadmin.security.mfa.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/security/mfa')
export class SuperadminSecurityMfaCommandController {
  constructor(private readonly service: SuperadminSecurityMfaService) {}

  @Put()
  updatePolicy(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updatePolicy(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.mfa.view', 'superadmin.security.mfa.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
