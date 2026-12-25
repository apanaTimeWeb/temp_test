// RESPONSIBILITY: Scoped PostgreSQL repository for actor MFA state across public.users and canonical public.user_mfa_enrollments, plus MFA audit logs (AD-U05-B01).
// FLOW: AdminSettingsSecurityMfaService -> AdminSettingsSecurityMfaRepository -> public.users | public.user_mfa_enrollments | public.audit_logs

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import type { EntityManager } from 'typeorm';

export interface UserMfaStateRecord {
  readonly email: string;
  readonly mfaEnabled: boolean;
  readonly mfaSecretEncrypted: string | null;
  readonly mfaEnrolledAt: string | null;
}

export interface MfaAuditLogInput {
  readonly libraryId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: 'MFA_ENABLED' | 'MFA_DISABLED';
  readonly requestId: string;
  readonly oldMfaEnabled: boolean;
  readonly newMfaEnabled: boolean;
}

interface UserMfaStateRow {
  readonly email: string;
  readonly mfa_enabled: boolean;
  readonly mfa_secret_encrypted: string | null;
  readonly mfa_enrolled_at: Date | string | null;
}

const toIsoOrNull = (v: Date | string | null | undefined): string | null =>
  v ? (v instanceof Date ? v.toISOString() : String(v)) : null;

@Injectable()
export class AdminSettingsSecurityMfaRepository {
  /** [Scope: MASTER_DB] Upserts canonical TOTP row in public.user_mfa_enrollments inside active transaction. */
  private async upsertTotpEnrollment(
    manager: EntityManager,
    userId: string,
    status: 'PENDING' | 'ACTIVE' | 'DISABLED',
    enrolledAtIso: string | null,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_mfa_enrollments
        (id, user_id, method, status, enrolled_at, last_verified_at, secret_ref, created_at, updated_at, deleted_at)
       VALUES ($1::uuid, $2::uuid, 'TOTP', $3, $4::timestamptz, $4::timestamptz, NULL, NOW(), NOW(), NULL)
       ON CONFLICT (user_id, method) DO UPDATE SET
         status = EXCLUDED.status,
         enrolled_at = EXCLUDED.enrolled_at,
         last_verified_at = EXCLUDED.last_verified_at,
         secret_ref = NULL,
         deleted_at = NULL,
         updated_at = NOW()`,
      [randomUUID(), userId, status, enrolledAtIso],
    );
  }

  /** [Scope: MASTER_DB] Reads verified actor's unified MFA enrollment state with optional row lock. */
  async getUserMfaState(manager: EntityManager, userId: string, forUpdate = false): Promise<UserMfaStateRecord | null> {
    const rows = (await manager.query(
      `SELECT u.email,
              (u.mfa_enabled AND (mfa.id IS NULL OR UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED'))) AS mfa_enabled,
              CASE WHEN UPPER(COALESCE(mfa.status, '')) IN ('RESET', 'DISABLED') THEN NULL ELSE u.mfa_secret_encrypted END AS mfa_secret_encrypted,
              CASE
                WHEN u.mfa_enabled AND (mfa.id IS NULL OR UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED'))
                  THEN COALESCE(mfa.enrolled_at, u.mfa_enrolled_at)
                ELSE NULL
              END AS mfa_enrolled_at
       FROM public.users u
       LEFT JOIN public.user_mfa_enrollments mfa
         ON mfa.user_id = u.id AND mfa.method = 'TOTP' AND mfa.deleted_at IS NULL
       WHERE u.id = $1::uuid AND u.deleted_at IS NULL${forUpdate ? ' FOR UPDATE OF u' : ''}`,
      [userId],
    )) as UserMfaStateRow[];
    const row = rows[0];
    if (!row) return null;
    return {
      email: row.email,
      mfaEnabled: Boolean(row.mfa_enabled),
      mfaSecretEncrypted: row.mfa_secret_encrypted ?? null,
      mfaEnrolledAt: toIsoOrNull(row.mfa_enrolled_at),
    };
  }

  /** [Scope: MASTER_DB] Persists encrypted pending TOTP secret on users and mirrors PENDING status into user_mfa_enrollments. */
  async savePendingMfaSecret(manager: EntityManager, userId: string, encryptedSecret: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.users
       SET mfa_secret_encrypted = $2, mfa_enabled = false, mfa_enrolled_at = NULL,
           updated_at = NOW(), revision = revision + 1
       WHERE id = $1::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [userId, encryptedSecret],
    ));
    if (rows.length === 0) return false;
    await this.upsertTotpEnrollment(manager, userId, 'PENDING', null);
    return true;
  }

  /** [Scope: MASTER_DB] Marks verified actor's MFA as enabled on both users and canonical user_mfa_enrollments. */
  async enableUserMfa(manager: EntityManager, userId: string): Promise<{ enrolledAt: string | null } | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.users
       SET mfa_enabled = true, mfa_enrolled_at = clock_timestamp(),
           updated_at = NOW(), revision = revision + 1
       WHERE id = $1::uuid AND deleted_at IS NULL AND mfa_secret_encrypted IS NOT NULL
       RETURNING mfa_enrolled_at`,
      [userId],
    )) as Array<{ mfa_enrolled_at: Date | string | null }>;
    if (!rows[0]) return null;
    const enrolledAt = toIsoOrNull(rows[0].mfa_enrolled_at);
    await this.upsertTotpEnrollment(manager, userId, 'ACTIVE', enrolledAt);
    return { enrolledAt };
  }

  /** [Scope: MASTER_DB] Disables MFA, wipes stored encrypted secret, and mirrors DISABLED status into user_mfa_enrollments. */
  async disableUserMfa(manager: EntityManager, userId: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.users
       SET mfa_enabled = false, mfa_secret_encrypted = NULL, mfa_enrolled_at = NULL,
           updated_at = NOW(), revision = revision + 1
       WHERE id = $1::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [userId],
    ));
    if (rows.length === 0) return false;
    await this.upsertTotpEnrollment(manager, userId, 'DISABLED', null);
    return true;
  }

  /** [Scope: MASTER_DB] Appends non-secret MFA lifecycle event to public.audit_logs in active tx. */
  async writeMfaAuditLog(manager: EntityManager, input: MfaAuditLogInput): Promise<void> {
    const reason = input.operation === 'MFA_ENABLED' ? 'TOTP MFA verified and enabled' : 'TOTP MFA verified and disabled';
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, old_value, new_value)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'USER_MFA', $6, $7::uuid, $8, $9::jsonb, $10::jsonb)`,
      [
        randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
        input.actorId, input.requestId, reason,
        JSON.stringify({ mfaEnabled: input.oldMfaEnabled }),
        JSON.stringify({ mfaEnabled: input.newMfaEnabled }),
      ],
    );
  }
}
