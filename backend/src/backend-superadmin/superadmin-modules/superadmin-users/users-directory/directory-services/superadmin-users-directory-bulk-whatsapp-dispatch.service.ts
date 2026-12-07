import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '../directory-constants/superadmin-users-directory-constants.ts';
import { SuperadminUsersDirectoryBulkWhatsappDispatchSchema } from '../directory-dto/superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.ts';
import { SuperadminUsersDirectoryValidationException } from '../directory-exceptions/superadmin-users-directory-exceptions.ts';
import { SuperadminUsersDirectorySearchRepository } from '../directory-repositories/superadmin-users-directory-search.repository.ts';
import type { UsersDirectoryActorContext } from '../directory-types/superadmin-users-directory-types.ts';
import { SuperadminUsersDirectoryAuthorizationService } from './superadmin-users-directory-authorization.service.ts';

@Injectable()
export class SuperadminUsersDirectoryBulkWhatsappDispatchService {
  constructor(
    private readonly auth: SuperadminUsersDirectoryAuthorizationService,
    private readonly repository: SuperadminUsersDirectorySearchRepository,
  ) {}

  execute(
    actor: UsersDirectoryActorContext,
    rawInput: unknown,
  ): { dispatchedCount: number; skippedCount: number; eligibleUserIds: readonly string[] } {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.WHATSAPP_DISPATCH);
    const parsed = SuperadminUsersDirectoryBulkWhatsappDispatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException(parsed.error.message);
    }

    const idSet = new Set(parsed.data.userIds);
    const eligible = this.repository
      .all()
      .filter((u) => idSet.has(u.id) && typeof u.phone === 'string' && u.phone.trim().length > 0);

    return {
      dispatchedCount: eligible.length,
      skippedCount: parsed.data.userIds.length - eligible.length,
      eligibleUserIds: eligible.map((u) => u.id),
    };
  }
}
