import { Body, Controller, Delete, Get, Headers, Param, Post } from '@nestjs/common';
import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';

@Controller('superadmin/api-access/keys')
export class SuperadminApiAccessKeysQueryController {
  constructor(private readonly service: SuperadminApiAccessKeysService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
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

@Controller('superadmin/api-access/keys')
export class SuperadminApiAccessKeysCommandController {
  constructor(private readonly service: SuperadminApiAccessKeysService) {}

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
