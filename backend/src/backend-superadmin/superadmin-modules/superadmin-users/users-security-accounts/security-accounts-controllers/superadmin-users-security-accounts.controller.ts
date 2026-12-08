import { Body, Controller, Headers, Post } from '@nestjs/common';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

@Controller('superadmin/users/security-accounts')
export class SuperadminUsersSecurityAccountsController {
  constructor(private readonly service: SuperadminUsersSecurityAccountsGovernanceService) {}

  @Post('lock')
  lock(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.lockAccount(this.extractActor(headers), body);
  }

  @Post('temp-elevation')
  elevate(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.grantTempElevation(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.users.security_accounts.lock', 'superadmin.users.security_accounts.elevate'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
