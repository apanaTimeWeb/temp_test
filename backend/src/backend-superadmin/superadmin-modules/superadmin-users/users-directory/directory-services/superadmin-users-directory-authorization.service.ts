import { Injectable } from '@nestjs/common';
import { SuperadminUsersDirectoryForbiddenException } from '../directory-exceptions/superadmin-users-directory-exceptions.ts';
import type { UsersDirectoryActorContext } from '../directory-types/superadmin-users-directory-types.ts';

@Injectable()
export class SuperadminUsersDirectoryAuthorizationService {
  assertAuthorized(actor: UsersDirectoryActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminUsersDirectoryForbiddenException('USERS.DIRECTORY.ACTOR_MISSING');
    }
    if (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') {
      throw new SuperadminUsersDirectoryForbiddenException('USERS.DIRECTORY.ROLE_DENIED');
    }
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminUsersDirectoryForbiddenException(
        `USERS.DIRECTORY.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
