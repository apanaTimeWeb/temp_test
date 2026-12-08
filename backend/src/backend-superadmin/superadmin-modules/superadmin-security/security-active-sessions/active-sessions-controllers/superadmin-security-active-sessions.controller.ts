import { Controller, Delete, Get, Headers, Param } from '@nestjs/common';
import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

@Controller('superadmin/security/active-sessions')
export class SuperadminSecurityActiveSessionsQueryController {
  constructor(private readonly service: SuperadminSecurityActiveSessionsService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.sessions.view', 'superadmin.security.sessions.revoke'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/security/active-sessions')
export class SuperadminSecurityActiveSessionsCommandController {
  constructor(private readonly service: SuperadminSecurityActiveSessionsService) {}

  @Delete(':sessionId')
  revoke(
    @Headers() headers: Record<string, string | undefined>,
    @Param('sessionId') sessionId: string,
  ) {
    return this.service.revoke(this.extractActor(headers), sessionId);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.sessions.view', 'superadmin.security.sessions.revoke'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
