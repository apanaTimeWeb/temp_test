// RESPONSIBILITY: Application service for users-directory bulk WhatsApp dispatch with SQL recipient lookup and audited dispatch logs.
// FLOW: CommandController -> SuperadminUsersDirectoryBulkWhatsappDispatchService -> UsersDirectoryRepositoryPort

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchSchema } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminUsersDirectoryValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';

import type {
  UsersDirectoryActorContext,
  UsersDirectoryRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@Injectable()
export class SuperadminUsersDirectoryBulkWhatsappDispatchService {
  constructor(
    private readonly auth: SuperadminUsersDirectoryAuthorizationService,
    private readonly repository: UsersDirectoryRepositoryPort,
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

    const candidates = await this.repository.findByIdsAsync(parsed.data.userIds);
    const eligible = candidates.filter(
      (u) => typeof u.phone === 'string' && u.phone.trim().length > 0,
    );
    const eligibleUserIds = eligible.map((u) => u.id);
    const skippedCount = parsed.data.userIds.length - eligible.length;

    await this.repository.recordWhatsappDispatchAsync({
      actor,
      eligibleUserIds,
      skippedCount,
      messageLength: parsed.data.message.length,
    });

    return {
      dispatchedCount: eligible.length,
      skippedCount,
      eligibleUserIds,
    };
  }
}
