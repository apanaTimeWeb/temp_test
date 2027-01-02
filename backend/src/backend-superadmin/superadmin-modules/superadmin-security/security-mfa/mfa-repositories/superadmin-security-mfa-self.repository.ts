// RESPONSIBILITY: Personal TOTP 2FA setup/verify/disable state machine for SuperAdmin accounts synced with public.users and public.user_mfa_enrollments.
// FLOW: SuperadminSecurityMfaSelfController -> SuperadminSecurityMfaSelfRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable, Optional, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { decryptMfaSecret, encryptMfaSecret } from '@/core/identity/helpers/core-mfa-cipher.helper.js';
import { buildTotpOtpAuthUri, generateTotpSecret, verifyTotpCode } from '@/core/identity/helpers/core-totp.helper.js';
import { hashMfaRecoveryCode } from '@/core/security/core-totp.helper.js';
import { SuperadminSecurityMfaInternalException, SuperadminSecurityMfaValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';

import type { DataSource } from 'typeorm';

const BACKUP_CODE_COUNT = 8;

function protectSecret(plaintext: string): string {
  if (process.env.MFA_ENCRYPTION_KEY?.trim()) return encryptMfaSecret(plaintext);
  if (process.env.NODE_ENV === 'production') {
    throw new ServiceUnavailableException('MFA_ENCRYPTION_KEY is required in production');
  }
  return plaintext;
}

function unprotectSecret(stored: string): string {
  return stored.startsWith('v1:') ? decryptMfaSecret(stored) : stored;
}

function hashBackupCode(code: string): string {
  return hashMfaRecoveryCode(code);
}

function generateBackupCodes(): string[] {
  return Array.from({ length: BACKUP_CODE_COUNT }, () => {
    const hex = randomBytes(5).toString('hex').toUpperCase();
    return `${hex.slice(0, 5)}-${hex.slice(5, 10)}`;
  });
}

@Injectable()
export class SuperadminSecurityMfaSelfRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDs(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityMfaInternalException(
      'SECURITY.MFA.DATASOURCE_UNAVAILABLE',
      'PostgreSQL DataSource is not initialized for personal MFA enrollment.',
      'errors.datasource_unavailable',
    );
  }

  async getStatus(actorId: string): Promise<{ mfaEnabled: boolean; enrollmentStatus: string | null }> {
    const ds = this.assertDs();
    const uRows = (await ds.query(
      `SELECT COALESCE((to_jsonb(u)->>'mfa_enabled')::boolean, false) AS mfa_enabled FROM public.users u WHERE u.id = $1::uuid AND u.deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<{ mfa_enabled?: boolean }>;
    const eRows = (await ds.query(
      `SELECT status FROM public.user_mfa_enrollments WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<{ status?: string | null }>;
    return {
      mfaEnabled: Boolean(uRows[0]?.mfa_enabled),
      enrollmentStatus: eRows[0]?.status ?? null,
    };
  }

  async beginSetup(actorId: string, email?: string): Promise<{ secretKey: string; qrPayload: string }> {
    const ds = this.assertDs();
    const secretKey = generateTotpSecret(20);
    const storedSecret = protectSecret(secretKey);
    await ds.transaction(async (tx) => {
      const existingRows = (await tx.query(
        `SELECT status FROM public.user_mfa_enrollments WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
        [actorId],
      )) as Array<{ status?: string | null }>;
      if (['ACTIVE', 'VERIFIED', 'ENROLLED'].includes((existingRows[0]?.status ?? '').toUpperCase())) {
        throw new SuperadminSecurityMfaValidationException('SECURITY.MFA.ALREADY_ENABLED', 'Two-factor authentication is already active. Disable it before setting up a new secret.', 'errors.already_enabled');
      }
      await tx.query(
        `INSERT INTO public.user_mfa_enrollments
           (id, user_id, method, status, enrolled_at, last_verified_at, secret_ref, created_at, updated_at, deleted_at)
         VALUES ($1::uuid, $2::uuid, 'TOTP', 'PENDING', NULL, NULL, $3::text, NOW(), NOW(), NULL)
         ON CONFLICT (user_id, method) DO UPDATE SET
           status = 'PENDING', secret_ref = EXCLUDED.secret_ref, deleted_at = NULL, updated_at = NOW()`,
        [randomUUID(), actorId, storedSecret],
      );
    });
    const qrPayload = buildTotpOtpAuthUri({
      issuer: 'SmartLibrary',
      accountName: email?.trim() || actorId,
      secret: secretKey,
    });
    return { secretKey, qrPayload };
  }

  async verifyAndEnable(actorId: string, totpCode: string): Promise<{ mfaEnabled: true; backupCodes: string[] }> {
    const ds = this.assertDs();
    return ds.transaction(async (tx) => {
      const rows = (await tx.query(
        `SELECT secret_ref FROM public.user_mfa_enrollments WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
        [actorId],
      )) as Array<{ secret_ref?: string | null }>;
      const rawSecret = typeof rows[0]?.secret_ref === 'string' ? rows[0].secret_ref.trim() : '';
      if (!rawSecret) {
        throw new SuperadminSecurityMfaValidationException('SECURITY.MFA.SETUP_REQUIRED', 'Start 2FA setup before verifying a code.', 'errors.setup_required');
      }
      const secret = unprotectSecret(rawSecret);
      if (!verifyTotpCode(secret, String(totpCode ?? ''), { window: 1 })) {
        throw new SuperadminSecurityMfaValidationException('SECURITY.MFA.CODE_INVALID', 'Invalid 6-digit authenticator verification code.', 'errors.code_invalid');
      }
      const storedEncrypted = rawSecret.startsWith('v1:') ? rawSecret : protectSecret(secret);
      const backupCodes = generateBackupCodes();
      const backupHashes = backupCodes.map(hashBackupCode);
      await tx.query(
        `UPDATE public.users SET mfa_enabled = true, mfa_secret_encrypted = $2::text, mfa_recovery_codes_hashes = $3::jsonb, mfa_enrolled_at = COALESCE(mfa_enrolled_at, clock_timestamp()), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE id = $1::uuid AND deleted_at IS NULL`,
        [actorId, storedEncrypted, JSON.stringify(backupHashes)],
      );
      await tx.query(
        `UPDATE public.user_mfa_enrollments SET status = 'ACTIVE', enrolled_at = COALESCE(enrolled_at, NOW()), last_verified_at = NOW(), updated_at = NOW()
          WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL`,
        [actorId],
      );
      await tx.query(`DELETE FROM public.user_mfa_backup_codes WHERE user_id = $1::uuid AND used_at IS NULL`, [actorId]);
      for (const codeHash of backupHashes) {
        await tx.query(
          `INSERT INTO public.user_mfa_backup_codes (id, user_id, library_id, code_hash, used_at, created_at)
           VALUES ($1::uuid, $2::uuid, NULL, $3::varchar, NULL, NOW())`,
          [randomUUID(), actorId, codeHash],
        );
      }
      return { mfaEnabled: true, backupCodes };
    });
  }

  async disable(actorId: string, totpCode?: string): Promise<{ mfaEnabled: false }> {
    const ds = this.assertDs();
    return ds.transaction(async (tx) => {
      const rows = (await tx.query(
        `SELECT status, secret_ref FROM public.user_mfa_enrollments WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
        [actorId],
      )) as Array<{ status?: string | null; secret_ref?: string | null }>;
      const rawSecret = typeof rows[0]?.secret_ref === 'string' ? rows[0].secret_ref.trim() : '';
      const isActive = ['ACTIVE', 'VERIFIED', 'ENROLLED'].includes((rows[0]?.status ?? '').toUpperCase());
      let effectiveSecret = rawSecret;
      if (isActive && !effectiveSecret) {
        const uSec = (await tx.query(`SELECT mfa_secret_encrypted FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorId])) as Array<{ mfa_secret_encrypted?: string | null }>;
        effectiveSecret = typeof uSec[0]?.mfa_secret_encrypted === 'string' ? uSec[0].mfa_secret_encrypted.trim() : '';
      }
      if (isActive && (!effectiveSecret || !totpCode || !verifyTotpCode(unprotectSecret(effectiveSecret), totpCode, { window: 1 }))) {
        throw new SuperadminSecurityMfaValidationException('SECURITY.MFA.CODE_INVALID', 'Valid 6-digit authenticator code is required to disable 2FA.', 'errors.code_invalid');
      }
      await tx.query(
        `UPDATE public.users SET mfa_enabled = false, mfa_secret_encrypted = NULL, mfa_recovery_codes_hashes = NULL, mfa_enrolled_at = NULL, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE id = $1::uuid AND deleted_at IS NULL`,
        [actorId],
      );
      await tx.query(
        `UPDATE public.user_mfa_enrollments SET status = 'DISABLED', enrolled_at = NULL, last_verified_at = NULL, secret_ref = NULL, updated_at = NOW()
          WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL`,
        [actorId],
      );
      await tx.query(`DELETE FROM public.user_mfa_backup_codes WHERE user_id = $1::uuid AND used_at IS NULL`, [actorId]);
      await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL`, [actorId]);
      return { mfaEnabled: false };
    });
  }
}
