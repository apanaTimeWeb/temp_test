// RESPONSIBILITY: Identity/RBAC/library read repository for public auth sign-in (Rule 7, 39A).
// FLOW: PublicAuthSignInService -> PublicAuthSignInReadRepository -> Master PostgreSQL DataSource

import { Injectable, Logger } from '@nestjs/common';

import {
  PublicAuthSignInMapper,
  type PublicAuthSignInUserDbRow,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';

import type { EntityManager } from 'typeorm';
import type { PublicAuthSignInUserDomain } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in.domain.js';

/**
 * Parameterized read repository querying `public.users`, `public.role_user_assignments`,
 * `public.permission_role_assignments`, `public.user_login_attempts`, and `public.libraries`
 * (tables owned by `src/core/identity`, `src/core/authorization`, and `src/core/tenant-registry`).
 */
import { isIpAllowedByPolicy } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-policy.helper.js';

@Injectable()
export class PublicAuthSignInReadRepository {
  private readonly logger = new Logger(PublicAuthSignInReadRepository.name);

  constructor(private readonly mapper: PublicAuthSignInMapper = new PublicAuthSignInMapper()) {}

  /** Finds an active (non-deleted) user by normalized lowercase email. */
  async findUserByEmail(manager: EntityManager, normalizedEmail: string): Promise<PublicAuthSignInUserDomain | null> {
    const rows = (await manager.query(
      `SELECT u.id::text AS id,
              u.email,
              u.display_name,
              u.password_hash,
              u.status,
              COALESCE((to_jsonb(u)->>'is_temporary_password')::boolean, false) AS is_temporary_password,
              COALESCE((to_jsonb(u)->>'mfa_enabled')::boolean, false) AS mfa_enabled,
              to_jsonb(u)->>'mfa_secret_encrypted' AS mfa_secret_encrypted,
              to_jsonb(u)->'mfa_recovery_codes_hashes' AS mfa_recovery_codes_hashes
       FROM public.users u
       WHERE lower(btrim(u.email)) = $1 AND u.deleted_at IS NULL
       LIMIT 1`,
      [normalizedEmail],
    )) as PublicAuthSignInUserDbRow[];

    const row = rows[0];
    return row ? this.mapper.toDomain(row) : null;
  }

  /** Finds and locks an active user by UUID for MFA verification and atomic recovery-code consumption. */
  async findUserByIdForMfa(manager: EntityManager, userId: string): Promise<PublicAuthSignInUserDomain | null> {
    const rows = (await manager.query(
      `SELECT u.id::text AS id,
              u.email,
              u.display_name,
              u.password_hash,
              u.status,
              COALESCE((to_jsonb(u)->>'is_temporary_password')::boolean, false) AS is_temporary_password,
              COALESCE((to_jsonb(u)->>'mfa_enabled')::boolean, false) AS mfa_enabled,
              to_jsonb(u)->>'mfa_secret_encrypted' AS mfa_secret_encrypted,
              to_jsonb(u)->'mfa_recovery_codes_hashes' AS mfa_recovery_codes_hashes
       FROM public.users u
       WHERE u.id = $1::uuid AND u.deleted_at IS NULL
       LIMIT 1
       FOR UPDATE`,
      [userId],
    )) as PublicAuthSignInUserDbRow[];

    const row = rows[0];
    return row ? this.mapper.toDomain(row) : null;
  }

  /** Counts recent failed login attempts within the lockout observation window (Rule 54). */
  async countRecentFailedAttempts(
    manager: EntityManager,
    userId: string,
    windowMinutes: number,
  ): Promise<number> {
    const rows = (await manager.query(
      `SELECT COUNT(*)::int AS failed_count
       FROM public.user_login_attempts
       WHERE user_id = $1::uuid
         AND status = 'FAILED'
         AND (failure_reason IS NULL OR failure_reason IN ('INVALID_CREDENTIALS', 'MFA_INVALID_TOTP', 'MFA_INVALID_RECOVERY_CODE'))
         AND occurred_at >= clock_timestamp() - ($2::int * interval '1 minute')`,
      [userId, windowMinutes],
    )) as Array<{ failed_count: number | string }>;

    const count = Number(rows[0]?.failed_count ?? 0);
    return Number.isFinite(count) ? count : 0;
  }

  /** Returns all active, non-expired role names assigned to the user. */
  async findAssignedRolesByUserId(manager: EntityManager, userId: string): Promise<string[]> {
    const roleRows = (await manager.query(
      `SELECT lower(r.name) AS role_name
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())`,
      [userId],
    )) as Array<{ role_name: string }>;

    return roleRows.map((row) => row.role_name);
  }

  /**
   * Loads authoritative tenant scope (`libraryId`, `branchId`) and permission keys
   * from `role_user_assignments` and `permission_role_assignments` for the signed-in role.
   */
  async findAuthorizationClaimsByUserAndRole(
    manager: EntityManager,
    userId: string,
    roleName: string,
  ): Promise<{ libraryId?: string; branchId?: string; permissions: string[] }> {
    const scopeRows = (await manager.query(
      `SELECT rua.library_id::text AS library_id, rua.branch_ref_id::text AS branch_id
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND lower(r.name) = lower($2)
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
       ORDER BY rua.created_at ASC
       LIMIT 1`,
      [userId, roleName],
    )) as Array<{ library_id: string | null; branch_id: string | null }>;

    const permRows = (await manager.query(
      `SELECT DISTINCT p.permission_key
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       INNER JOIN public.permission_role_assignments pa ON pa.role_id = r.id AND pa.deleted_at IS NULL
       INNER JOIN public.permissions p ON p.id = pa.permission_id AND p.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND lower(r.name) = lower($2)
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())`,
      [userId, roleName],
    )) as Array<{ permission_key: string }>;

    return {
      libraryId: scopeRows[0]?.library_id ?? undefined,
      branchId: scopeRows[0]?.branch_id ?? undefined,
      permissions: permRows.map((r) => r.permission_key),
    };
  }

  /** Verifies that a tenant library remains active or on trial (blocks SUSPENDED, DRAFT, MAINTENANCE, etc.). */
  async isLibraryActive(manager: EntityManager, libraryId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id
       FROM public.libraries
       WHERE id = $1::uuid
         AND deleted_at IS NULL
         AND UPPER(COALESCE(status, '')) IN ('ACTIVE', 'TRIAL')
       LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Safely resolves the library's configured IANA timezone (`public.libraries.timezone`), falling back to `'Asia/Kolkata'`. */
  async findLibraryTimezone(manager: EntityManager, libraryId?: string): Promise<string> {
    if (!libraryId) return 'Asia/Kolkata';
    try {
      const rows = (await manager.query(
        `SELECT NULLIF(BTRIM(timezone), '') AS timezone
         FROM public.libraries
         WHERE id = $1::uuid
           AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId],
      )) as Array<{ timezone?: string | null }>;
      const tz = rows[0]?.timezone?.trim();
      return tz && tz.length > 0 ? tz : 'Asia/Kolkata';
    } catch {
      return 'Asia/Kolkata';
    }
  }

  /** Safely resolves display names for the tenant library and assigned branch without ever blocking sign-in. */
  async findLibraryAndBranchNames(
    manager: EntityManager,
    libraryId?: string,
    branchId?: string,
  ): Promise<{ libraryName?: string; branchName?: string }> {
    if (!libraryId) return {};
    const libRows = (await manager.query(
      `SELECT NULLIF(BTRIM(name), '') AS library_name FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ library_name?: string | null }>;
    const libraryName = libRows[0]?.library_name?.trim() || undefined;
    if (!branchId) return { ...(libraryName ? { libraryName } : {}) };
    const brRows = (await manager.query(
      `SELECT NULLIF(BTRIM(name), '') AS branch_name FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ branch_name?: string | null }>;
    const branchName = brRows[0]?.branch_name?.trim() || undefined;
    return { ...(libraryName ? { libraryName } : {}), ...(branchName ? { branchName } : {}) };
  }

  /** Reads active tenant security policy (`admin_security_policies`) if present; returns null on PG 42P01. */
  async findSecurityPolicy(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ mfaRequired: boolean; sessionTimeoutMinutes: number; maxFailedAttempts: number; ipAllowlist: string[] } | null> {
    let rows: Array<{ mfa_required: boolean; session_timeout_minutes: number; max_failed_attempts: number; ip_allowlist: unknown }>;
    try {
      rows = (await manager.query(
        `SELECT mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist
         FROM public.admin_security_policies
         WHERE library_id = $1::uuid AND deleted_at IS NULL
         LIMIT 1`,
        [libraryId],
      )) as Array<{ mfa_required: boolean; session_timeout_minutes: number; max_failed_attempts: number; ip_allowlist: unknown }>;
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01') {
        this.logger.warn(`SIGN_IN.SECURITY_POLICY_TABLE_MISSING libraryId=${libraryId}`);
        return null;
      }
      throw err;
    }
    const row = rows[0];
    if (!row) return null;
    const allowlist = Array.isArray(row.ip_allowlist) ? row.ip_allowlist.filter((ip): ip is string => typeof ip === 'string') : [];
    return {
      mfaRequired: Boolean(row.mfa_required),
      sessionTimeoutMinutes: Number.isFinite(Number(row.session_timeout_minutes)) ? Number(row.session_timeout_minutes) : 60,
      maxFailedAttempts: Number.isFinite(Number(row.max_failed_attempts)) ? Number(row.max_failed_attempts) : 5,
      ipAllowlist: allowlist,
    };
  }

  /** Reads authoritative platform login policy (`superadmin_security_login_policy_records`); fail-open (`null`) on PG 42P01 or empty. */
  async findPlatformLoginPolicy(
    manager: EntityManager,
  ): Promise<{ maxFailed: number; lockDurationMinutes: number; sessionTimeoutMinutes: number; forceLogout: boolean } | null> {
    try {
      const rows = (await manager.query(
        `SELECT max_failed, lock_duration, session_timeout, force_logout
         FROM public.superadmin_security_login_policy_records
         WHERE policy_key = 'default' AND deleted_at IS NULL
         LIMIT 1`,
      )) as Array<{ max_failed: number; lock_duration: number; session_timeout: number; force_logout: boolean }>;
      const row = rows[0];
      if (!row) return null;
      return {
        maxFailed: Math.max(3, Number(row.max_failed) || 5),
        lockDurationMinutes: Math.max(1, Number(row.lock_duration) || 15),
        sessionTimeoutMinutes: Math.max(1, Number(row.session_timeout) || 1440),
        forceLogout: Boolean(row.force_logout),
      };
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01') return null;
      throw err;
    }
  }

  /** Evaluates active `superadmin_security_ip_firewall_records` CIDR rules (`ALLOW` overrides `BLOCK`; empty/invalid IP fails open). */
  async evaluatePlatformIpRules(manager: EntityManager, ipAddress?: string | null): Promise<boolean> {
    const clean = (ipAddress ?? '').trim().replace(/^::ffff:/i, '');
    if (!clean || !/^[0-9a-fA-F.:]+$/.test(clean)) return true;
    try {
      const rows = (await manager.query(
        `SELECT cidr, action
         FROM public.superadmin_security_ip_firewall_records
         WHERE deleted_at IS NULL AND btrim(COALESCE(cidr, '')) <> ''
         LIMIT 500`,
      )) as Array<{ cidr: string; action: string }>;
      if (rows.length === 0) return true;
      const matched = rows.filter((r) => isIpAllowedByPolicy(clean, [r.cidr]));
      if (matched.length === 0) return true;
      if (matched.some((r) => ['ALLOW', 'ALLOWED'].includes(String(r.action).toUpperCase()))) return true;
      return !matched.some((r) => ['BLOCK', 'BLOCKED'].includes(String(r.action).toUpperCase()));
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01' || code === '22P02') return true;
      throw err;
    }
  }

  /** Reads authoritative platform MFA policy (`superadmin_security_mfa_policy_records`); fail-open (`null`) on PG 42P01 or empty. */
  async findPlatformMfaPolicy(
    manager: EntityManager,
  ): Promise<{ enabled: boolean; enforceSuperadminsOnly: boolean; requireForAdmins: boolean; requireForSuperadmins: boolean } | null> {
    try {
      const rows = (await manager.query(
        `SELECT enabled, enforced_for_superadmin, enforced_for_library_admin
         FROM public.superadmin_security_mfa_policy_records
         WHERE policy_key = 'default' AND deleted_at IS NULL
         LIMIT 1`,
      )) as Array<{ enabled: boolean; enforced_for_superadmin: boolean; enforced_for_library_admin: boolean }>;
      const row = rows[0];
      if (!row) return null;
      return {
        enabled: Boolean(row.enabled),
        enforceSuperadminsOnly: Boolean(row.enforced_for_superadmin) && !Boolean(row.enforced_for_library_admin),
        requireForAdmins: Boolean(row.enforced_for_library_admin),
        requireForSuperadmins: Boolean(row.enforced_for_superadmin),
      };
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01') return null;
      throw err;
    }
  }

  /** Returns unused SHA-256 backup code hashes stored in `public.user_mfa_backup_codes` for the user. */
  async findUnusedMfaBackupCodeHashes(manager: EntityManager, userId: string): Promise<string[]> {
    const rows = (await manager.query(
      `SELECT code_hash
         FROM public.user_mfa_backup_codes
        WHERE user_id = $1::uuid
          AND used_at IS NULL
        ORDER BY created_at ASC`,
      [userId],
    )) as Array<{ code_hash?: string | null }>;
    return rows.map((r) => String(r.code_hash ?? '').trim()).filter(Boolean);
  }

  /** Returns `true` if `users.password_changed_at` is set and older than `superadmin_security_password_policy_records.expiry` days. */
  async isUserPasswordExpired(manager: EntityManager, userId: string): Promise<boolean> {
    try {
      const rows = (await manager.query(
        `SELECT (u.password_changed_at IS NOT NULL AND p.expiry > 0
                 AND u.password_changed_at < clock_timestamp() - (p.expiry::int * interval '1 day')) AS expired
           FROM public.users u
           CROSS JOIN (
             SELECT expiry FROM public.superadmin_security_password_policy_records
              WHERE policy_key = 'default' AND deleted_at IS NULL LIMIT 1
           ) p
          WHERE u.id = $1::uuid AND u.deleted_at IS NULL LIMIT 1`,
        [userId],
      )) as Array<{ expired?: boolean | null }>;
      return Boolean(rows[0]?.expired);
    } catch (err) {
      const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
      if (code === '42P01' || code === '42703') return false;
      throw err;
    }
  }
}
