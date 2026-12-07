import { Controller, Get, Headers, Query } from '@nestjs/common';
import {
  SUPERADMIN_USERS_DIRECTORY_PERMISSIONS,
  SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX,
} from '../directory-constants/superadmin-users-directory-constants.ts';
import { SuperadminUsersDirectoryUserCreateService } from '../directory-services/superadmin-users-directory-user-create.service.ts';
import type { UsersDirectoryActorContext } from '../directory-types/superadmin-users-directory-types.ts';

@Controller(SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX)
export class SuperadminUsersDirectoryQueryController {
  constructor(private readonly service: SuperadminUsersDirectoryUserCreateService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: Record<string, unknown>,
  ) {
    return this.service.list(this.extractActor(headers), query);
  }

  private extractActor(headers: Record<string, string | undefined>): UsersDirectoryActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.VIEW];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
    };
  }
}
