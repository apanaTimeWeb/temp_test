import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

@Controller('superadmin/security/login-security')
export class SuperadminSecurityLoginSecurityQueryController {
  constructor(private readonly service: SuperadminSecurityLoginSecurityService) {}

  @Get()
  getPolicy(@Headers() headers: Record<string, string | undefined>) {
    return this.service.getPolicy(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.login.view', 'superadmin.security.login.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/security/login-security')
export class SuperadminSecurityLoginSecurityCommandController {
  constructor(private readonly service: SuperadminSecurityLoginSecurityService) {}

  @Put()
  updatePolicy(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updatePolicy(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.login.view', 'superadmin.security.login.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
