// RESPONSIBILITY: Application service for users-directory (authorization): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminUsersDirectoryBulkWhatsappDispatchService | SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryAuthorizationService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminUsersDirectoryForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';

import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

/**
 * superadmin-users-directory-authorization.service implementation.
 */
@Injectable()
export class SuperadminUsersDirectoryAuthorizationService {
  /**
   * @description Executes assertAuthorized operation.
   * @returns Operation result.
   */
  assertAuthorized(actor: UsersDirectoryActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminUsersDirectoryForbiddenException('USERS.DIRECTORY.ACTOR_MISSING');
    }
    assertSuperadminActor(actor, undefined, 'USERS.DIRECTORY.ROLE_DENIED');
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminUsersDirectoryForbiddenException(
        `USERS.DIRECTORY.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
