// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Headers, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller('superadmin/users/security-accounts')
export class SuperadminUsersSecurityAccountsController {
  constructor(private readonly service: SuperadminUsersSecurityAccountsGovernanceService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post('lock')
  lock(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.lockAccount(this.extractActor(headers), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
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
