// RESPONSIBILITY: PostgreSQL repository for libraries-profile-configuration (profile read, update, password change).
// FLOW: Profile query/update services -> SuperadminLibrariesProfileConfigurationRepository -> PostgreSQL (users, user_mfa_enrollments, user_sessions, audit_logs, outbox_events)

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import {
  isCorePasswordReused,
  loadCorePlatformPasswordPolicy,
  recordCorePasswordHistory,
  validateCorePasswordComplexity,
} from '@/core/security/core-password-policy.helper.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-events.constants.js';
import {
  appendProfileAuditAndOutbox,
  assertProfileDataSource,
  loadProfileTelemetry,
  mapProfilePgError,
  normalizeAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration-helpers.js';
import {
  revokeOtherActiveSessionsTx,
  revokeOwnSingleSessionTx,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration-sessions.helper.js';
import type { LibraryProfileReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-query.service.js';
import type { LibraryProfileWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';
import type {
  LibraryProfileConfigurationDomainRecord,
  ProfileWriteActorMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

interface UserProfileRow {
  readonly id: string;
  readonly display_name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly status: string;
  readonly revision: number;
  readonly has_avatar?: boolean;
}

@Injectable()
export class SuperadminLibrariesProfileConfigurationRepository
  implements LibraryProfileReadPort, LibraryProfileWritePort
{
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  async findByActorId(actorId: string, currentSessionId?: string): Promise<LibraryProfileConfigurationDomainRecord | null> {
    const ds = assertProfileDataSource(this.dataSource);
    try {
      const rows = (await ds.query(
        `SELECT id::text, display_name, email, phone, status, revision, (avatar_storage_key IS NOT NULL) AS has_avatar FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [actorId],
      )) as UserProfileRow[];
      if (rows.length === 0) return null;
      const telemetry = await loadProfileTelemetry(ds, actorId, currentSessionId);
      return { id: rows[0].id, fullName: rows[0].display_name, email: rows[0].email, phone: rows[0].phone ?? '', revision: rows[0].revision, status: rows[0].status, hasAvatar: Boolean(rows[0].has_avatar), ...telemetry };
    } catch (error) {
      mapProfilePgError(error);
    }
  }

  async updateProfile(actorId: string, _idempotencyKey: string, payload: unknown, meta?: ProfileWriteActorMeta): Promise<LibraryProfileConfigurationDomainRecord> {
    const ds = assertProfileDataSource(this.dataSource);
    const p = payload as { fullName: string; email: string; phone: string | null };
    const normalizedPhone = p.phone && p.phone.trim().length > 0 ? p.phone.trim() : null;
    const auditMeta = normalizeAuditMeta(meta);
    try {
      const updated = await ds.transaction(async (tx) => {
        const existing = (await tx.query(`SELECT revision, status FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`, [actorId])) as Array<{ revision: number; status: string }>;
        if (existing.length === 0) throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
        const conflicts = (await tx.query(`SELECT 1 FROM public.users WHERE LOWER(email) = LOWER($1) AND id <> $2::uuid LIMIT 1`, [p.email, actorId])) as Array<Record<string, unknown>>;
        if (conflicts.length > 0) throw new ConflictException('Email address is already in use by another account.');
        const rows = extractReturningRows<UserProfileRow>(
          await tx.query(
            `UPDATE public.users SET display_name = $2, email = LOWER($3), phone = $4, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL RETURNING id::text, display_name, email, phone, status, revision, (avatar_storage_key IS NOT NULL) AS has_avatar`,
            [actorId, p.fullName, p.email, normalizedPhone],
          ),
        );
        if (rows.length === 0) throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
        await appendProfileAuditAndOutbox(tx, { actorId, eventType: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.PROFILE_UPDATED, auditMeta, oldRevision: existing[0].revision, newRevision: rows[0].revision });
        return rows[0];
      });
      const telemetry = await loadProfileTelemetry(ds, actorId, meta?.sessionId);
      return { id: updated.id, fullName: updated.display_name, email: updated.email, phone: updated.phone ?? '', revision: updated.revision, status: updated.status, hasAvatar: Boolean(updated.has_avatar), ...telemetry };
    } catch (error) {
      mapProfilePgError(error);
    }
  }

  async changePassword(
    actorId: string,
    _idempotencyKey: string,
    currentPassword: string,
    newPassword: string,
    meta?: ProfileWriteActorMeta,
  ): Promise<void> {
    const ds = assertProfileDataSource(this.dataSource);
    const auditMeta = normalizeAuditMeta(meta);

    try {
      const revokedIds = await ds.transaction(async (tx) => {
        const existing = (await tx.query(
          `SELECT password_hash, revision FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`,
          [actorId],
        )) as Array<{ password_hash: string | null; revision: number }>;
        if (existing.length === 0) throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
        const storedHash = existing[0].password_hash;
        if (!storedHash) throw new BadRequestException('No password hash configured for current account verification.');
        const [salt, expectedHex] = storedHash.split(':');
        if (!salt || !expectedHex) throw new BadRequestException('Current master password verification failed.');
        const actual = scryptSync(currentPassword, salt, 64);
        const expected = Buffer.from(expectedHex, 'hex');
        if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
          throw new BadRequestException('Current master password is incorrect.');
        }

        const policy = await loadCorePlatformPasswordPolicy(tx);
        const policyViolation = validateCorePasswordComplexity(newPassword, policy);
        if (policyViolation) {
          throw new BadRequestException(policyViolation);
        }
        if (await isCorePasswordReused(tx, actorId, newPassword, storedHash, policy.preventHistoryCount)) {
          throw new BadRequestException(
            `New password cannot match your current password or any of your last ${policy.preventHistoryCount} passwords.`,
          );
        }

        const nextSalt = randomBytes(16).toString('hex');
        const nextDerived = scryptSync(newPassword, nextSalt, 64).toString('hex');
        const rows = extractReturningRows<{ revision: number }>(
          await tx.query(
            `UPDATE public.users
             SET password_hash = $2, is_temporary_password = false, password_changed_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid AND deleted_at IS NULL
             RETURNING revision`,
            [actorId, `${nextSalt}:${nextDerived}`],
          ),
        );
        if (rows.length === 0) throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
        await recordCorePasswordHistory(tx, actorId, storedHash, policy.preventHistoryCount);

        const revoked = await revokeOtherActiveSessionsTx(tx, actorId, meta?.sessionId);
        await appendProfileAuditAndOutbox(tx, {
          actorId,
          eventType: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.PASSWORD_CHANGED,
          auditMeta,
          oldRevision: existing[0].revision,
          newRevision: rows[0].revision,
        });
        return revoked;
      });
      await Promise.all(revokedIds.map((id) => this.authContext?.invalidateSession(actorId, id)));
    } catch (error) {
      mapProfilePgError(error);
    }
  }

  async revokeOwnSession(actorId: string, sessionId: string, meta?: ProfileWriteActorMeta): Promise<void> {
    const ds = assertProfileDataSource(this.dataSource);
    const auditMeta = normalizeAuditMeta(meta);
    try {
      const revokedId = await ds.transaction((tx) =>
        revokeOwnSingleSessionTx(tx, { actorId, sessionId, currentSessionId: meta?.sessionId, auditMeta }),
      );
      await this.authContext?.invalidateSession(actorId, revokedId);
    } catch (error) {
      mapProfilePgError(error);
    }
  }
}
