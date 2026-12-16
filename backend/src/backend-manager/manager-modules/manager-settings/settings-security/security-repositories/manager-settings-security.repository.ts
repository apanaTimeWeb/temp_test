// RESPONSIBILITY: Parameterized SQL repository for manager security settings, MFA enrollment, sessions, and login attempts.
// FLOW: ManagerSettingsSecurityService -> ManagerSettingsSecurityRepository -> PostgreSQL (admin_security_policies, admin_security_fraud_alerts, users, user_mfa_enrollments, user_sessions, user_login_attempts)

import { createHmac, randomUUID } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSecurityActiveSessionDomain,
  ManagerSecurityAlertDomain,
  ManagerSecurityLoginHistoryDomain,
  ManagerSecurityPolicyDomain,
  ManagerSecurityProfileDomain,
  ManagerSecurityTwoFactorDomain,
  ManagerSettingsSecurityOverviewDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { UpdateManagerSecurityPolicyDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function deriveDeterministicTotpSecret(seed: string): string {
  const digest = createHmac('sha256', 'smartlibrary-manager-totp-v1').update(seed).digest();
  let output = '';
  for (let i = 0; i < 16; i += 1) {
    output += BASE32_ALPHABET[digest[i] % BASE32_ALPHABET.length];
  }
  return output;
}

function inferDeviceType(device: string | null, browser: string | null): 'desktop' | 'mobile' | 'tablet' {
  const combined = `${device ?? ''} ${browser ?? ''}`.toLowerCase();
  if (combined.includes('ipad') || combined.includes('tablet')) return 'tablet';
  if (combined.includes('mobile') || combined.includes('android') || combined.includes('iphone')) return 'mobile';
  return 'desktop';
}

function inferOsLabel(device: string | null, browser: string | null): string {
  const combined = `${device ?? ''} ${browser ?? ''}`.toLowerCase();
  if (combined.includes('windows')) return 'Windows';
  if (combined.includes('mac') || combined.includes('ios')) return 'macOS / iOS';
  if (combined.includes('android')) return 'Android';
  if (combined.includes('linux')) return 'Linux';
  return 'Web Client';
}

function formatDateLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTimeLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extractReturningRows<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) {
    if (Array.isArray(raw[0])) return raw[0] as T[];
    return raw as T[];
  }
  return [];
}

/**
 * [Scope: TENANT_DB] manager-settings-security.repository implementation.
 */
@Injectable()
export class ManagerSettingsSecurityRepository {
  constructor(
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}
  async getSecurityOverview(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    actorUserId?: string,
    currentSessionId?: string,
    limit = 50,
    offset = 0,
  ): Promise<ManagerSettingsSecurityOverviewDomain> {
    const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit)));
    const safeOffset = Math.max(0, Math.trunc(offset));

    const policyRows = (await manager.query(
      `SELECT
        mfa_required AS "mfaRequired",
        session_timeout_minutes AS "sessionTimeoutMinutes",
        max_failed_attempts AS "maxFailedAttempts",
        ip_allowlist AS "ipAllowlist"
       FROM public.admin_security_policies
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
      [libraryId],
    )) as ManagerSecurityPolicyDomain[];

    const policy: ManagerSecurityPolicyDomain = policyRows[0] ?? {
      mfaRequired: false,
      sessionTimeoutMinutes: 60,
      maxFailedAttempts: 5,
      ipAllowlist: [],
    };

    const alertParams: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) alertParams.push(branchId);

    const recentAlerts = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", severity, entity_type AS "entityType",
        action_title AS "actionTitle", target_entity AS "targetEntity",
        manager_name AS "managerName", ip_address AS "ipAddress",
        created_at::text AS "createdAt"
       FROM public.admin_security_fraud_alerts
      WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
      ORDER BY created_at DESC
      LIMIT 20`,
      alertParams,
    )) as ManagerSecurityAlertDomain[];

    let profile: ManagerSecurityProfileDomain | undefined;
    let twoFactor: ManagerSecurityTwoFactorDomain | undefined;
    let activeSessions: ManagerSecurityActiveSessionDomain[] | undefined;
    let loginHistory: ManagerSecurityLoginHistoryDomain[] | undefined;

    if (actorUserId) {
      const profileRows = (await manager.query(
        `SELECT
          u.display_name,
          u.email,
          u.phone,
          u.created_at::text AS created_at,
          u.updated_at::text AS updated_at,
          COALESCE(
            (SELECT r.name
             FROM public.role_user_assignments rua
             INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
             WHERE rua.user_id = u.id AND rua.library_id = $2::uuid AND rua.deleted_at IS NULL
             ORDER BY rua.created_at DESC
             LIMIT 1),
            'Library Branch Manager'
          ) AS role_name,
          COALESCE(
            (SELECT b.name FROM public.branches b WHERE b.library_id = $2::uuid AND ($3::uuid IS NULL OR b.id = $3::uuid) AND b.deleted_at IS NULL ORDER BY b.created_at ASC LIMIT 1),
            (SELECT l.name FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1),
            ''
          ) AS branch_name,
          COALESCE(
            (SELECT b.code FROM public.branches b WHERE b.library_id = $2::uuid AND ($3::uuid IS NULL OR b.id = $3::uuid) AND b.deleted_at IS NULL ORDER BY b.created_at ASC LIMIT 1),
            (SELECT l.code FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1),
            ''
          ) AS branch_code
         FROM public.users u
        WHERE u.id = $1::uuid AND u.deleted_at IS NULL
        LIMIT 1`,
        [actorUserId, libraryId, branchId ?? null],
      )) as Array<{
        display_name: string | null;
        email: string | null;
        phone: string | null;
        created_at: string | null;
        updated_at: string | null;
        role_name: string | null;
        branch_name: string | null;
        branch_code: string | null;
      }>;

      const uRow = profileRows[0];
      if (uRow) {
        profile = {
          name: uRow.display_name ?? 'Manager',
          role: uRow.role_name ?? 'Library Branch Manager',
          email: uRow.email ?? '',
          phone: uRow.phone ?? '',
          branchName: uRow.branch_name ?? '',
          branchCode: uRow.branch_code ?? '',
          accountCreated: formatDateLabel(uRow.created_at),
          lastPasswordChanged: formatDateLabel(uRow.updated_at),
        };
      }

      const mfaRows = (await manager.query(
        `SELECT status, secret_ref, last_verified_at::text AS last_verified_at, enrolled_at::text AS enrolled_at
           FROM public.user_mfa_enrollments
          WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL
          LIMIT 1`,
        [actorUserId],
      )) as Array<{
        status: string;
        secret_ref: string | null;
        last_verified_at: string | null;
        enrolled_at: string | null;
      }>;

      const mfaRow = mfaRows[0];
      const secretKey = mfaRow?.secret_ref?.trim() || deriveDeterministicTotpSecret(actorUserId);
      const accountLabel = encodeURIComponent(profile?.email || actorUserId);
      const mfaEnabled = mfaRow ? mfaRow.status.toUpperCase() === 'ACTIVE' : policy.mfaRequired;
      twoFactor = {
        enabled: mfaEnabled,
        secretKey,
        qrPayload: `otpauth://totp/SmartLibrary:${accountLabel}?secret=${secretKey}&issuer=SmartLibrary`,
        backupCodesRemaining: mfaEnabled ? 8 : 0,
        lastVerified: mfaRow?.last_verified_at ? formatDateLabel(mfaRow.last_verified_at) : undefined,
      };

      const sessionRows = (await manager.query(
        `SELECT id::text AS id, device, browser, location, ip_address::text AS ip_address, last_seen_at::text AS last_seen_at
           FROM public.user_sessions
          WHERE user_id = $1::uuid
            AND deleted_at IS NULL
            AND revoked_at IS NULL
            AND LOWER(status) = 'active'
            AND (expires_at IS NULL OR expires_at > NOW())
          ORDER BY last_seen_at DESC
          LIMIT 50`,
        [actorUserId],
      )) as Array<{
        id: string;
        device: string | null;
        browser: string | null;
        location: string | null;
        ip_address: string | null;
        last_seen_at: string | null;
      }>;

      activeSessions = sessionRows.map((s) => ({
        id: s.id,
        device: s.device ?? 'Manager Workstation',
        browser: s.browser ?? 'Web Browser',
        os: inferOsLabel(s.device, s.browser),
        ip: s.ip_address ?? '—',
        location: s.location ?? '—',
        lastActive: formatDateTimeLabel(s.last_seen_at),
        isCurrent: Boolean(currentSessionId && s.id.toLowerCase() === currentSessionId.toLowerCase()),
        deviceType: inferDeviceType(s.device, s.browser),
      }));

      const attemptRows = (await manager.query(
        `SELECT id::text AS id, occurred_at::text AS occurred_at, ip_address::text AS ip_address,
                device, browser, status, failure_reason
           FROM public.user_login_attempts
          WHERE user_id = $1::uuid
          ORDER BY occurred_at DESC
          LIMIT $2 OFFSET $3`,
        [actorUserId, safeLimit, safeOffset],
      )) as Array<{
        id: string;
        occurred_at: string | null;
        ip_address: string | null;
        device: string | null;
        browser: string | null;
        status: string;
        failure_reason: string | null;
      }>;

      loginHistory = attemptRows.map((a) => ({
        id: a.id,
        timestamp: formatDateTimeLabel(a.occurred_at),
        ip: a.ip_address ?? '—',
        device: a.device ?? 'Unknown Device',
        browser: a.browser ?? 'Unknown Browser',
        location: '—',
        status: a.status?.toLowerCase() === 'success' ? 'success' : 'failed',
        ...(a.failure_reason ? { failureReason: a.failure_reason } : {}),
      }));
    }

    return {
      policy,
      recentAlerts,
      ...(profile ? { profile } : {}),
      mfaRequired: twoFactor ? twoFactor.enabled : policy.mfaRequired,
      ...(twoFactor ? { twoFactor } : {}),
      ...(activeSessions ? { activeSessions } : {}),
      ...(loginHistory ? { loginHistory } : {}),
    };
  }

  async updateSecurityPolicy(
    manager: EntityManager,
    libraryId: string,
    dto: UpdateManagerSecurityPolicyDto,
    actorUserId?: string,
    currentSessionId?: string,
  ): Promise<ManagerSettingsSecurityOverviewDomain> {
    const requestedMfa = dto.mfaRequired ?? dto.twoFactorEnabled;

    if (dto.mfaRequired !== undefined || dto.sessionTimeoutMinutes !== undefined || dto.twoFactorEnabled !== undefined) {
      const existing = (await manager.query(
        `SELECT id FROM public.admin_security_policies WHERE library_id = $1::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
        [libraryId],
      )) as Array<{ id: string }>;

      if (existing[0]) {
        await manager.query(
          `UPDATE public.admin_security_policies
              SET mfa_required = COALESCE($3, mfa_required),
                  session_timeout_minutes = COALESCE($4, session_timeout_minutes),
                  updated_at = NOW()
            WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
          [libraryId, existing[0].id, requestedMfa ?? null, dto.sessionTimeoutMinutes ?? null],
        );
      } else {
        await manager.query(
          `INSERT INTO public.admin_security_policies (
            id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist
          ) VALUES ($1::uuid, $2::uuid, $3, $4, 5, '[]'::jsonb)`,
          [randomUUID(), libraryId, requestedMfa ?? false, dto.sessionTimeoutMinutes ?? 60],
        );
      }
    }

    if (actorUserId && requestedMfa !== undefined) {
      const existingMfa = (await manager.query(
        `SELECT id FROM public.user_mfa_enrollments WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
        [actorUserId],
      )) as Array<{ id: string }>;
      const nextStatus = requestedMfa ? 'ACTIVE' : 'DISABLED';

      if (existingMfa[0]) {
        await manager.query(
          `UPDATE public.user_mfa_enrollments
              SET status = $2,
                  enrolled_at = CASE WHEN $2 = 'ACTIVE' THEN COALESCE(enrolled_at, NOW()) ELSE enrolled_at END,
                  last_verified_at = CASE WHEN $2 = 'ACTIVE' THEN NOW() ELSE last_verified_at END,
                  updated_at = NOW()
            WHERE id = $1::uuid`,
          [existingMfa[0].id, nextStatus],
        );
      } else {
        await manager.query(
          `INSERT INTO public.user_mfa_enrollments (
            id, user_id, method, status, enrolled_at, last_verified_at, secret_ref
          ) VALUES ($1::uuid, $2::uuid, 'TOTP', $3, CASE WHEN $3 = 'ACTIVE' THEN NOW() ELSE NULL END, CASE WHEN $3 = 'ACTIVE' THEN NOW() ELSE NULL END, $4)`,
          [randomUUID(), actorUserId, nextStatus, deriveDeterministicTotpSecret(actorUserId)],
        );
      }
    }

    return this.getSecurityOverview(manager, libraryId, dto.branchId, actorUserId, currentSessionId);
  }

  async revokeSession(
    manager: EntityManager,
    actorUserId: string,
    sessionId: string,
  ): Promise<{ revokedSessionId: string } | null> {
    const rows = extractReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.user_sessions
            SET status = 'REVOKED',
                revoked_at = NOW(),
                updated_at = NOW(),
                revision = revision + 1
          WHERE id = $1::uuid
            AND user_id = $2::uuid
            AND deleted_at IS NULL
            AND revoked_at IS NULL
          RETURNING id::text AS id`,
        [sessionId, actorUserId],
      ),
    );
    if (rows[0]) {
      await this.authContext?.invalidateSession(actorUserId, sessionId);
    }
    return rows[0] ? { revokedSessionId: rows[0].id } : null;
  }

  async revokeOtherSessions(
    manager: EntityManager,
    actorUserId: string,
    exceptSessionId?: string,
  ): Promise<{ revokedCount: number }> {
    const params: unknown[] = [actorUserId];
    let exceptClause = '';
    if (exceptSessionId) {
      params.push(exceptSessionId);
      exceptClause = ` AND id <> $2::uuid`;
    }
    const rows = extractReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.user_sessions
            SET status = 'REVOKED',
                revoked_at = NOW(),
                updated_at = NOW(),
                revision = revision + 1
          WHERE user_id = $1::uuid
            AND deleted_at IS NULL
            AND revoked_at IS NULL
            AND LOWER(status) = 'active'${exceptClause}
          RETURNING id::text AS id`,
        params,
      ),
    );
    if (rows.length > 0) {
      await this.authContext?.invalidateUser(actorUserId);
    }
    return { revokedCount: rows.length };
  }

  async lockUserForPasswordUpdate(
    manager: EntityManager,
    userId: string,
  ): Promise<{ id: string; password_hash: string | null } | undefined> {
    const rows = (await manager.query(
      `SELECT id::text AS id, password_hash
         FROM public.users
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1
        FOR UPDATE`,
      [userId],
    )) as Array<{ id: string; password_hash: string | null }>;
    return rows[0];
  }

  async updateUserPassword(
    manager: EntityManager,
    userId: string,
    newHash: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE public.users
          SET password_hash = $1,
              is_temporary_password = false,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = $2::uuid AND deleted_at IS NULL`,
      [newHash, userId],
    );
  }
}
