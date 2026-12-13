// RESPONSIBILITY: Application service for users-directory (bulk whatsapp dispatch): orchestrates SuperadminUsersDirectoryAuthorizationService, SuperadminUsersDirectorySearchRepository; owns no SQL (Rule 7).
// FLOW: SuperadminUsersDirectoryCommandController -> SuperadminUsersDirectoryBulkWhatsappDispatchService -> SuperadminUsersDirectoryAuthorizationService | SuperadminUsersDirectorySearchRepository

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchSchema } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminUsersDirectoryValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';

import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

/**
 * superadmin-users-directory-bulk-whatsapp-dispatch.service implementation.
 */
@Injectable()
export class SuperadminUsersDirectoryBulkWhatsappDispatchService {
  constructor(
    private readonly auth: SuperadminUsersDirectoryAuthorizationService,
    private readonly repository: SuperadminUsersDirectorySearchRepository,
  ) {}

  async execute(
    actor: UsersDirectoryActorContext,
    rawInput: unknown,
  ): Promise<{ dispatchedCount: number; skippedCount: number; eligibleUserIds: readonly string[] }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.WHATSAPP_DISPATCH);
    const parsed = SuperadminUsersDirectoryBulkWhatsappDispatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException(parsed.error.message);
    }

    const idSet = new Set(parsed.data.userIds);
    const allUsers = await this.repository.allAsync();
    const eligible = allUsers.filter(
      (u) => idSet.has(u.id) && typeof u.phone === 'string' && u.phone.trim().length > 0,
    );

    return {
      dispatchedCount: eligible.length,
      skippedCount: parsed.data.userIds.length - eligible.length,
      eligibleUserIds: eligible.map((u) => u.id),
    };
  }
}
