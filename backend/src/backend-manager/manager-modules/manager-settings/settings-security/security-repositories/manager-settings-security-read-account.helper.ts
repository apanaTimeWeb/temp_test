// RESPONSIBILITY: Parameterized read helpers for actor security profile, MFA status, active sessions, and login history (Rule 75).
// FLOW: readSecurityOverview -> readSecurityActorAccount -> PostgreSQL

import {
  formatSecurityDateLabel,
  formatSecurityDateTimeLabel,
  inferSecurityDeviceType,
  inferSecurityOsLabel,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSecurityActiveSessionDomain,
  ManagerSecurityLoginHistoryDomain,
  ManagerSecurityProfileDomain,
  ManagerSecurityTwoFactorDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';

export interface SecurityActorAccountReadResult {
  profile?: ManagerSecurityProfileDomain;
  twoFactor: ManagerSecurityTwoFactorDomain;
  activeSessions: ManagerSecurityActiveSessionDomain[];
  activeSessionsTotal: number;
  loginHistory: ManagerSecurityLoginHistoryDomain[];
  loginHistoryTotal: number;
}

export async function readSecurityActorAccount(
  manager: EntityManager,
  libraryId: string,
  branchId: string | undefined,
  actorUserId: string,
  currentSessionId: string | undefined,
  safeLimit: number,
  safeOffset: number,
  safeSessionLimit: number,
  safeSessionOffset: number,
): Promise<SecurityActorAccountReadResult> {
  const profileRows = (await manager.query(
    `SELECT u.display_name, u.email, u.phone, u.created_at::text AS created_at,
            COALESCE(
              u.password_changed_at::text,
              (SELECT al.occurred_at::text FROM public.audit_logs al
                WHERE al.library_id = $2::uuid AND al.resource_type = 'users' AND al.resource_id = u.id::text AND al.operation = 'PASSWORD_CHANGED'
                ORDER BY al.occurred_at DESC LIMIT 1)
            ) AS last_password_changed_at,
            COALESCE((SELECT r.name FROM public.role_user_assignments rua INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.user_id = u.id AND rua.library_id = $2::uuid AND rua.deleted_at IS NULL ORDER BY rua.created_at DESC, rua.id DESC LIMIT 1), 'Library Branch Manager') AS role_name,
            COALESCE((SELECT b.name FROM public.branches b WHERE b.library_id = $2::uuid AND ($3::uuid IS NULL OR b.id = $3::uuid) AND b.deleted_at IS NULL ORDER BY b.created_at ASC, b.id ASC LIMIT 1), (SELECT l.name FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1), '') AS branch_name,
            COALESCE((SELECT b.code FROM public.branches b WHERE b.library_id = $2::uuid AND ($3::uuid IS NULL OR b.id = $3::uuid) AND b.deleted_at IS NULL ORDER BY b.created_at ASC, b.id ASC LIMIT 1), (SELECT l.code FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1), '') AS branch_code
       FROM public.users u WHERE u.id = $1::uuid AND u.deleted_at IS NULL LIMIT 1`,
    [actorUserId, libraryId, branchId ?? null],
  )) as Array<{ display_name: string | null; email: string | null; phone: string | null; created_at: string | null; last_password_changed_at: string | null; role_name: string | null; branch_name: string | null; branch_code: string | null }>;

  const uRow = profileRows[0];
  const profile: ManagerSecurityProfileDomain | undefined = uRow
    ? {
        name: uRow.display_name ?? 'Manager',
        role: uRow.role_name ?? 'Library Branch Manager',
        email: uRow.email ?? '',
        phone: uRow.phone ?? '',
        branchName: uRow.branch_name ?? '',
        branchCode: uRow.branch_code ?? '',
        accountCreated: formatSecurityDateLabel(uRow.created_at),
        lastPasswordChanged: uRow.last_password_changed_at ? formatSecurityDateLabel(uRow.last_password_changed_at) : '—',
      }
    : undefined;

  // Never expose raw TOTP secret_ref or otpauth:// payload on GET. Setup secret is returned once by POST /mfa/setup.
  const mfaRows = (await manager.query(
    `SELECT mfa.status,
            CASE
              WHEN COALESCE(u.mfa_enabled, false) AND (mfa.id IS NULL OR UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED'))
                THEN COALESCE(mfa.last_verified_at, mfa.enrolled_at, u.mfa_enrolled_at)::text
              ELSE NULL
            END AS last_verified_at,
            (COALESCE(u.mfa_enabled, false) AND (mfa.id IS NULL OR UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED'))) AS mfa_enabled
       FROM public.users u
       LEFT JOIN public.user_mfa_enrollments mfa
         ON mfa.user_id = u.id AND mfa.method = 'TOTP' AND mfa.deleted_at IS NULL
      WHERE u.id = $1::uuid AND u.deleted_at IS NULL
      ORDER BY mfa.created_at DESC NULLS LAST, mfa.id DESC NULLS LAST LIMIT 1`,
    [actorUserId],
  )) as Array<{ status: string | null; last_verified_at: string | null; mfa_enabled: boolean | null }>;

  const mfaRow = mfaRows[0];
  const mfaEnabled = mfaRow ? Boolean(mfaRow.mfa_enabled) : false;
  const isPendingSetup = Boolean(mfaRow?.status && mfaRow.status.toUpperCase() === 'PENDING' && !mfaEnabled);
  const backupCodeRows = (await manager.query(
    `SELECT COUNT(*)::int AS remaining FROM public.user_mfa_backup_codes WHERE user_id = $1::uuid AND used_at IS NULL`,
    [actorUserId],
  )) as Array<{ remaining?: number }>;
  const twoFactor: ManagerSecurityTwoFactorDomain = {
    enabled: mfaEnabled,
    pendingSetup: isPendingSetup,
    secretKey: '',
    qrPayload: '',
    backupCodesRemaining: Number(backupCodeRows[0]?.remaining ?? 0),
    ...(mfaRow?.last_verified_at ? { lastVerified: formatSecurityDateLabel(mfaRow.last_verified_at) } : {}),
  };

  const sessionCountRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.user_sessions
      WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL AND LOWER(status) = 'active'
        AND (expires_at IS NULL OR expires_at > NOW())`,
    [actorUserId],
  )) as Array<{ total?: number }>;
  const sessionRows = (await manager.query(
    `SELECT id::text AS id, device, browser, location, ip_address::text AS ip_address, last_seen_at::text AS last_seen_at
       FROM public.user_sessions
      WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL AND LOWER(status) = 'active'
        AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY last_seen_at DESC, id DESC LIMIT $2 OFFSET $3`,
    [actorUserId, safeSessionLimit, safeSessionOffset],
  )) as Array<{ id: string; device: string | null; browser: string | null; location: string | null; ip_address: string | null; last_seen_at: string | null }>;
  const activeSessions: ManagerSecurityActiveSessionDomain[] = sessionRows.map((s) => ({
    id: s.id,
    device: s.device ?? 'Manager Workstation',
    browser: s.browser ?? 'Web Browser',
    os: inferSecurityOsLabel(s.device, s.browser),
    ip: s.ip_address ?? '—',
    location: s.location ?? '—',
    lastActive: formatSecurityDateTimeLabel(s.last_seen_at),
    isCurrent: Boolean(currentSessionId && s.id.toLowerCase() === currentSessionId.toLowerCase()),
    deviceType: inferSecurityDeviceType(s.device, s.browser),
  }));

  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.user_login_attempts ula
      WHERE ula.user_id = $1::uuid
        AND EXISTS (SELECT 1 FROM public.role_user_assignments rua WHERE rua.user_id = $1::uuid AND rua.library_id = $2::uuid AND rua.deleted_at IS NULL)`,
    [actorUserId, libraryId],
  )) as Array<{ total: number }>;
  const attemptRows = (await manager.query(
    `SELECT ula.id::text AS id, ula.occurred_at::text AS occurred_at, ula.ip_address::text AS ip_address,
            ula.device, ula.browser, ula.location, ula.status, ula.failure_reason
       FROM public.user_login_attempts ula
      WHERE ula.user_id = $1::uuid
        AND EXISTS (SELECT 1 FROM public.role_user_assignments rua WHERE rua.user_id = $1::uuid AND rua.library_id = $2::uuid AND rua.deleted_at IS NULL)
      ORDER BY ula.occurred_at DESC, ula.id DESC LIMIT $3 OFFSET $4`,
    [actorUserId, libraryId, safeLimit, safeOffset],
  )) as Array<{ id: string; occurred_at: string | null; ip_address: string | null; device: string | null; browser: string | null; location: string | null; status: string; failure_reason: string | null }>;
  const loginHistory: ManagerSecurityLoginHistoryDomain[] = attemptRows.map((a) => ({
    id: a.id,
    timestamp: formatSecurityDateTimeLabel(a.occurred_at),
    ip: a.ip_address ?? '—',
    device: a.device ?? 'Unknown Device',
    browser: a.browser ?? 'Unknown Browser',
    location: a.location?.trim() || '—',
    status: a.status?.toLowerCase() === 'success' ? 'success' : 'failed',
    ...(a.failure_reason ? { failureReason: a.failure_reason } : {}),
  }));

  return {
    ...(profile ? { profile } : {}),
    twoFactor,
    activeSessions,
    activeSessionsTotal: Number(sessionCountRows[0]?.total ?? 0),
    loginHistory,
    loginHistoryTotal: Number(countRows[0]?.total ?? 0),
  };
}
