// RESPONSIBILITY: Keeps public.users and canonical public.user_mfa_enrollments synchronized inside the active transaction.
// FLOW: ManagerSettingsSecurityRepository -> syncActorMfaState -> public.users | public.user_mfa_enrollments

import { randomUUID } from 'node:crypto';

import { extractSecurityReturningRows } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security.mapper.js';
import { generateRandomBase32TotpSecret } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

import type { EntityManager } from 'typeorm';

/**
 * [Scope: MASTER_DB] Synchronizes actor MFA state across public.users and public.user_mfa_enrollments.
 * Updates public.users first (matching Admin/SuperAdmin lock order), never invents fake
 * mfa_secret_encrypted, and clears secrets/timestamps on disable.
 */
export async function syncActorMfaState(
  manager: EntityManager,
  actorUserId: string,
  enabled: boolean,
): Promise<boolean> {
  const userRows = extractSecurityReturningRows<{ id: string }>(
    await manager.query(
      enabled
        ? `UPDATE public.users
              SET mfa_enabled = true,
                  mfa_enrolled_at = COALESCE(mfa_enrolled_at, clock_timestamp()),
                  revision = revision + 1,
                  updated_at = CURRENT_TIMESTAMP
            WHERE id = $1::uuid AND deleted_at IS NULL
            RETURNING id::text AS id`
        : `UPDATE public.users
              SET mfa_enabled = false,
                  mfa_secret_encrypted = NULL,
                  mfa_enrolled_at = NULL,
                  revision = revision + 1,
                  updated_at = CURRENT_TIMESTAMP
            WHERE id = $1::uuid AND deleted_at IS NULL
            RETURNING id::text AS id`,
      [actorUserId],
    ),
  );
  if (userRows.length === 0) return false;

  const nextStatus = enabled ? 'ACTIVE' : 'DISABLED';
  const generatedSecret = enabled ? generateRandomBase32TotpSecret() : null;
  await manager.query(
    `INSERT INTO public.user_mfa_enrollments
       (id, user_id, method, status, enrolled_at, last_verified_at, secret_ref, created_at, updated_at, deleted_at)
     VALUES ($1::uuid, $2::uuid, 'TOTP', $3::text,
             CASE WHEN $3::text = 'ACTIVE' THEN NOW() ELSE NULL END,
             CASE WHEN $3::text = 'ACTIVE' THEN NOW() ELSE NULL END,
             $4::text, NOW(), NOW(), NULL)
     ON CONFLICT (user_id, method) DO UPDATE SET
       status = EXCLUDED.status,
       enrolled_at = CASE WHEN EXCLUDED.status = 'ACTIVE' THEN COALESCE(user_mfa_enrollments.enrolled_at, NOW()) ELSE NULL END,
       last_verified_at = CASE WHEN EXCLUDED.status = 'ACTIVE' THEN NOW() ELSE NULL END,
       secret_ref = CASE
         WHEN EXCLUDED.status = 'DISABLED' THEN NULL
         WHEN UPPER(COALESCE(user_mfa_enrollments.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')
           THEN user_mfa_enrollments.secret_ref
         ELSE COALESCE(NULLIF(BTRIM(user_mfa_enrollments.secret_ref), ''), EXCLUDED.secret_ref)
       END,
       deleted_at = NULL,
       updated_at = NOW()`,
    [randomUUID(), actorUserId, nextStatus, generatedSecret],
  );
  return true;
}
