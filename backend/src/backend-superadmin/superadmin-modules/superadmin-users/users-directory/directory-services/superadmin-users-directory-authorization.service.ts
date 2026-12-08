// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SuperadminUsersDirectoryForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

/**
 * superadmin-users-directory-authorization.service implementation.
 */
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
