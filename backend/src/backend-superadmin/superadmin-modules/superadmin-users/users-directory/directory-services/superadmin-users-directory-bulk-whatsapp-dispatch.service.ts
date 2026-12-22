// RESPONSIBILITY: Application service for users-directory bulk WhatsApp dispatch with deduplicated SQL recipient lookup and audited dispatch logs.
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

function formatZodIssueFields(issues: readonly { readonly path: readonly PropertyKey[] }[]): string {
  const fields = issues.map((i) => (i.path.length > 0 ? i.path.join('.') : 'payload'));
  return Array.from(new Set(fields)).join(',') || 'payload';
}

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
      throw new SuperadminUsersDirectoryValidationException(
        `USERS.DIRECTORY.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }

    const uniqueUserIds = Array.from(new Set(parsed.data.userIds));
    const candidates = await this.repository.findByIdsAsync(uniqueUserIds);
    const eligible = candidates.filter((u) => typeof u.phone === 'string' && u.phone.trim().length > 0);
    const eligibleUserIds = Array.from(new Set(eligible.map((u) => u.id)));
    const skippedCount = Math.max(0, uniqueUserIds.length - eligibleUserIds.length);

    await this.repository.recordWhatsappDispatchAsync({
      actor,
      eligibleUserIds,
      skippedCount,
      messageLength: parsed.data.message.length,
    });

    return {
      dispatchedCount: eligibleUserIds.length,
      skippedCount,
      eligibleUserIds,
    };
  }
}
