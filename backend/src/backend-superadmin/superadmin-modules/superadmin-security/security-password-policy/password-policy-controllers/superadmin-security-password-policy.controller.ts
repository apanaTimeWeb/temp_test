import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

@Controller('superadmin/security/password-policy')
export class SuperadminSecurityPasswordPolicyQueryController {
  constructor(private readonly service: SuperadminSecurityPasswordPolicyService) {}

  @Get()
  getPolicy(@Headers() headers: Record<string, string | undefined>) {
    return this.service.getPolicy(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.password_policy.view', 'superadmin.security.password_policy.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/security/password-policy')
export class SuperadminSecurityPasswordPolicyCommandController {
  constructor(private readonly service: SuperadminSecurityPasswordPolicyService) {}

  @Put()
  updatePolicy(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updatePolicy(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.password_policy.view', 'superadmin.security.password_policy.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
