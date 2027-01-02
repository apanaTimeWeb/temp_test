// RESPONSIBILITY: Real 2-step TOTP setup/verify/disable state machine synchronized across public.users and public.user_mfa_enrollments.
// FLOW: ManagerSettingsSecurityRepository -> manager-settings-security-mfa.helper.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { ServiceUnavailableException } from '@nestjs/common';

import { decryptMfaSecret, encryptMfaSecret } from '@/core/identity/helpers/core-mfa-cipher.helper.js';
import { hashMfaRecoveryCode } from '@/core/security/core-totp.helper.js';
import { ManagerSettingsSecurityValidationException } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';
import { extractSecurityReturningRows } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security.mapper.js';
import { generateRandomBase32TotpSecret } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';
import { verifyTotpCode } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-totp.helper.js';

import type { EntityManager } from 'typeorm';

function protectMfaSecretForStorage(plaintext: string): string {
  if (process.env.MFA_ENCRYPTION_KEY?.trim()) return encryptMfaSecret(plaintext);
  if (process.env.NODE_ENV === 'production') {
    throw new ServiceUnavailableException('MFA_ENCRYPTION_KEY is required in production');
  }
  return plaintext;
}

function unprotectStoredMfaSecret(stored: string): string {
  if (stored.startsWith('v1:')) return decryptMfaSecret(stored);
  return stored;
}

/** [Scope: MASTER_DB] Creates/refreshes a PENDING TOTP enrollment without activating MFA until verified. */
export async function beginActorMfaSetup(
  manager: EntityManager,
  actorUserId: string,
  accountEmail?: string,
): Promise<{ secretKey: string; qrPayload: string }> {
  const secretKey = generateRandomBase32TotpSecret();
  const storedSecret = protectMfaSecretForStorage(secretKey);
  await manager.query(
    `INSERT INTO public.user_mfa_enrollments
       (id, user_id, method, status, enrolled_at, last_verified_at, secret_ref, created_at, updated_at, deleted_at)
     VALUES ($1::uuid, $2::uuid, 'TOTP', 'PENDING', NULL, NULL, $3::text, NOW(), NOW(), NULL)
     ON CONFLICT (user_id, method) DO UPDATE SET
       status = CASE
         WHEN UPPER(COALESCE(user_mfa_enrollments.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')
           THEN user_mfa_enrollments.status
         ELSE 'PENDING'
       END,
       secret_ref = CASE
         WHEN UPPER(COALESCE(user_mfa_enrollments.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')
           THEN user_mfa_enrollments.secret_ref
         ELSE EXCLUDED.secret_ref
       END,
       deleted_at = NULL,
       updated_at = NOW()`,
    [randomUUID(), actorUserId, storedSecret],
  );
  const label = encodeURIComponent(accountEmail?.trim() || actorUserId);
  return {
    secretKey,
    qrPayload: `otpauth://totp/SmartLibrary:${label}?secret=${secretKey}&issuer=SmartLibrary`,
  };
}

const MFA_BACKUP_CODE_COUNT = 8;

function generateBackupCodes(count = MFA_BACKUP_CODE_COUNT): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const hex = randomBytes(5).toString('hex').toUpperCase();
    codes.push(`${hex.slice(0, 5)}-${hex.slice(5, 10)}`);
  }
  return codes;
}

function hashBackupCode(code: string): string {
  return hashMfaRecoveryCode(code);
}

/** [Scope: MASTER_DB] Verifies RFC 6238 TOTP code against PENDING secret, activates MFA, and rotates 8 one-time backup codes atomically. */
export async function verifyAndEnableActorMfa(
  manager: EntityManager,
  actorUserId: string,
  totpCode: string,
  libraryId?: string,
): Promise<string[] | null> {
  const rows = (await manager.query(
    `SELECT status, secret_ref FROM public.user_mfa_enrollments
      WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
    [actorUserId],
  )) as Array<{ status: string | null; secret_ref: string | null }>;
  const rawSecret = typeof rows[0]?.secret_ref === 'string' ? rows[0].secret_ref.trim() : '';
  if (!rawSecret) {
    throw new ManagerSettingsSecurityValidationException('Start 2FA setup before verifying a code');
  }
  const secret = unprotectStoredMfaSecret(rawSecret);
  if (!verifyTotpCode(secret, totpCode)) {
    throw new ManagerSettingsSecurityValidationException('Invalid 6-digit authenticator verification code');
  }

  const backupCodes = generateBackupCodes(MFA_BACKUP_CODE_COUNT);
  const backupHashes = backupCodes.map(hashBackupCode);
  const userRows = extractSecurityReturningRows<{ id: string }>(
    await manager.query(
      `UPDATE public.users
          SET mfa_enabled = true,
              mfa_secret_encrypted = $2::text,
              mfa_recovery_codes_hashes = $3::jsonb,
              mfa_enrolled_at = COALESCE(mfa_enrolled_at, clock_timestamp()),
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = $1::uuid AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [actorUserId, rawSecret.startsWith('v1:') ? rawSecret : protectMfaSecretForStorage(secret), JSON.stringify(backupHashes)],
    ),
  );
  if (userRows.length === 0) return null;

  await manager.query(
    `UPDATE public.user_mfa_enrollments
        SET status = 'ACTIVE', enrolled_at = COALESCE(enrolled_at, NOW()), last_verified_at = NOW(), updated_at = NOW()
      WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL`,
    [actorUserId],
  );

  await manager.query(
    `DELETE FROM public.user_mfa_backup_codes WHERE user_id = $1::uuid AND used_at IS NULL`,
    [actorUserId],
  );
  const valuesSql: string[] = [];
  const params: unknown[] = [actorUserId, libraryId ?? null];
  for (const codeHash of backupHashes) {
    params.push(randomUUID(), codeHash);
    const idx = params.length;
    valuesSql.push(`($${idx - 1}::uuid, $1::uuid, $2::uuid, $${idx}::varchar, NULL, NOW())`);
  }
  await manager.query(
    `INSERT INTO public.user_mfa_backup_codes (id, user_id, library_id, code_hash, used_at, created_at)
     VALUES ${valuesSql.join(', ')}`,
    params,
  );
  return backupCodes;
}

/** [Scope: MASTER_DB] Verifies current TOTP code (when secret exists) and disables MFA cleanly. */
export async function disableActorMfa(
  manager: EntityManager,
  actorUserId: string,
  totpCode?: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT status, secret_ref FROM public.user_mfa_enrollments
      WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
    [actorUserId],
  )) as Array<{ status: string | null; secret_ref: string | null }>;
  const rawSecret = typeof rows[0]?.secret_ref === 'string' ? rows[0].secret_ref.trim() : '';
  const status = (rows[0]?.status ?? '').toUpperCase();
  const isActive = status === 'ACTIVE' || status === 'VERIFIED' || status === 'ENROLLED';
  if (isActive && rawSecret && (!totpCode || !verifyTotpCode(unprotectStoredMfaSecret(rawSecret), totpCode))) {
    throw new ManagerSettingsSecurityValidationException('Valid 6-digit authenticator code is required to disable 2FA');
  }

  const userRows = extractSecurityReturningRows<{ id: string }>(
    await manager.query(
      `UPDATE public.users
          SET mfa_enabled = false,
              mfa_secret_encrypted = NULL,
              mfa_recovery_codes_hashes = NULL,
              mfa_enrolled_at = NULL,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = $1::uuid AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [actorUserId],
    ),
  );
  if (userRows.length === 0) return false;

  await manager.query(
    `UPDATE public.user_mfa_enrollments
        SET status = 'DISABLED', enrolled_at = NULL, last_verified_at = NULL, secret_ref = NULL, updated_at = NOW()
      WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL`,
    [actorUserId],
  );
  await manager.query(
    `DELETE FROM public.user_mfa_backup_codes WHERE user_id = $1::uuid AND used_at IS NULL`,
    [actorUserId],
  );
  return true;
}
