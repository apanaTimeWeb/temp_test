// RESPONSIBILITY: Application service for users-directory per-user security actions (lock/unlock, MFA reset, force password reset, sessions, login history).
// FLOW: SuperadminUsersDirectorySecurityController -> SuperadminUsersDirectorySecurityService -> UsersDirectorySecurityRepositoryPort

import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';

import type {
  UsersDirectoryActorContext,
  UsersDirectorySecurityRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

const UuidSchema = z.string().uuid();
const LockPayloadSchema = z.object({
  locked: z.boolean().default(true),
  reason: z.string().trim().min(3).max(300).optional(),
}).strict();
const RevokeSessionPayloadSchema = z.object({
  sessionId: z.string().uuid(),
}).strict();

@Injectable()
export class SuperadminUsersDirectorySecurityService {
  constructor(
    private readonly auth: SuperadminUsersDirectoryAuthorizationService,
    private readonly repo: UsersDirectorySecurityRepositoryPort,
  ) {}

  private assertUuid(id: string, code = 'USERS.DIRECTORY.INVALID_USER_ID'): string {
    const parsed = UuidSchema.safeParse(id?.trim());
    if (!parsed.success) throw new SuperadminUsersDirectoryValidationException(code);
    return parsed.data;
  }

  async getSecurityDetail(actor: UsersDirectoryActorContext, userId: string) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.VIEW);
    return this.repo.getSecurityDetailAsync(this.assertUuid(userId));
  }

  async lockAccount(actor: UsersDirectoryActorContext, userId: string, rawInput: unknown) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.UPDATE);
    const id = this.assertUuid(userId);
    if (actor.actorId.toLowerCase() === id.toLowerCase()) {
      throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.CANNOT_SELF_LOCK');
    }
    const parsed = LockPayloadSchema.safeParse(rawInput ?? {});
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.LOCK_VALIDATION_FAILED');
    }
    const locked = parsed.data.locked;
    const reason = parsed.data.reason?.trim() || (locked ? 'Security precaution by SuperAdmin' : 'Account unlocked by SuperAdmin');
    return this.repo.lockAccountAsync({ userId: id, locked, reason, actor });
  }

  async markPasswordReset(actor: UsersDirectoryActorContext, userId: string) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.UPDATE);
    return this.repo.markPasswordResetAsync(this.assertUuid(userId), actor);
  }

  async resetMfa(actor: UsersDirectoryActorContext, userId: string) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.UPDATE);
    return this.repo.resetMfaAsync(this.assertUuid(userId), actor);
  }

  async revokeSession(actor: UsersDirectoryActorContext, userId: string, rawInput: unknown) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.UPDATE);
    const id = this.assertUuid(userId);
    const parsed = RevokeSessionPayloadSchema.safeParse(rawInput ?? {});
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.INVALID_SESSION_ID');
    }
    return this.repo.revokeSessionAsync(id, parsed.data.sessionId, actor);
  }

  async revokeAllSessions(actor: UsersDirectoryActorContext, userId: string) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.UPDATE);
    return this.repo.revokeAllSessionsAsync(this.assertUuid(userId), actor);
  }
}
