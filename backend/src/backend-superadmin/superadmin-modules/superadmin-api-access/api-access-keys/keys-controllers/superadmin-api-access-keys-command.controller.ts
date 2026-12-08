// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, Headers, Param, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller('superadmin/api-access/keys')
export class SuperadminApiAccessKeysCommandController {
  constructor(private readonly service: SuperadminApiAccessKeysService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post()
  issue(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.issue(this.extractActor(headers), body);
  }

  @Delete(':keyId')
  revoke(@Headers() headers: Record<string, string | undefined>, @Param('keyId') keyId: string) {
    return this.service.revoke(this.extractActor(headers), keyId);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.api_access.keys.view',
          'superadmin.api_access.keys.create',
          'superadmin.api_access.keys.revoke',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
