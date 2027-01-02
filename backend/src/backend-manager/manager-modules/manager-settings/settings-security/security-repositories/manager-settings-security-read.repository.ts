// RESPONSIBILITY: Parameterized read repository for manager security overview (no secret leaks, real audit password date, tenant-checked login history).
// FLOW: ManagerSettingsSecurityRepository -> readSecurityOverview -> readSecurityActorAccount -> PostgreSQL

import { readSecurityActorAccount } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-read-account.helper.js';
import { assertSecurityBranchBelongsToLibrary } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerPasswordPolicyRuleDomain,
  ManagerSecurityAlertDomain,
  ManagerSecurityPolicyDomain,
  ManagerSettingsSecurityOverviewDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';

const DEFAULT_PLATFORM_PASSWORD_POLICY: ManagerPasswordPolicyRuleDomain = {
  minLength: 12,
  requireUpper: true,
  requireLower: true,
  requireNumbers: true,
  requireSymbol: true,
  expiryDays: 90,
};

export async function readPlatformPasswordPolicy(manager: EntityManager): Promise<ManagerPasswordPolicyRuleDomain> {
  try {
    const rows = (await manager.query(
      `SELECT length, upper, require_lowercase, require_numbers, symbol, expiry
         FROM public.superadmin_security_password_policy_records
        WHERE deleted_at IS NULL
        ORDER BY updated_at DESC NULLS LAST LIMIT 1`,
    )) as Array<{
      length?: number | null;
      upper?: boolean | null;
      require_lowercase?: boolean | null;
      require_numbers?: boolean | null;
      symbol?: boolean | null;
      expiry?: number | null;
    }>;
    const row = rows[0];
    if (!row) return DEFAULT_PLATFORM_PASSWORD_POLICY;
    return {
      minLength: Math.min(128, Math.max(8, Number(row.length ?? 12))),
      requireUpper: row.upper !== false,
      requireLower: row.require_lowercase !== false,
      requireNumbers: row.require_numbers !== false,
      requireSymbol: row.symbol !== false,
      expiryDays: Math.max(0, Number(row.expiry ?? 90)),
    };
  } catch {
    return DEFAULT_PLATFORM_PASSWORD_POLICY;
  }
}

export async function readSecurityOverview(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  actorUserId?: string,
  currentSessionId?: string,
  limit = 50,
  offset = 0,
  sessionLimit = 50,
  sessionOffset = 0,
): Promise<ManagerSettingsSecurityOverviewDomain> {
  if (branchId) await assertSecurityBranchBelongsToLibrary(manager, libraryId, branchId);
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit)));
  const safeOffset = Math.max(0, Math.trunc(offset));
  const safeSessionLimit = Math.min(100, Math.max(1, Math.trunc(sessionLimit)));
  const safeSessionOffset = Math.max(0, Math.trunc(sessionOffset));
  const passwordPolicy = await readPlatformPasswordPolicy(manager);

  const policyRows = (await manager.query(
    `SELECT mfa_required AS "mfaRequired", session_timeout_minutes AS "sessionTimeoutMinutes",
            max_failed_attempts AS "maxFailedAttempts", ip_allowlist AS "ipAllowlist"
       FROM public.admin_security_policies
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      ORDER BY created_at ASC, id ASC LIMIT 1`,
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
    `SELECT id, branch_id AS "branchId", severity, entity_type AS "entityType",
            action_title AS "actionTitle", target_entity AS "targetEntity",
            manager_name AS "managerName", ip_address AS "ipAddress", created_at::text AS "createdAt"
       FROM public.admin_security_fraud_alerts
      WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
      ORDER BY created_at DESC, id DESC LIMIT 20`,
    alertParams,
  )) as ManagerSecurityAlertDomain[];

  const accountData = actorUserId
    ? await readSecurityActorAccount(
        manager, libraryId, branchId, actorUserId, currentSessionId,
        safeLimit, safeOffset, safeSessionLimit, safeSessionOffset,
      )
    : undefined;

  return {
    policy,
    passwordPolicy,
    recentAlerts,
    mfaRequired: policy.mfaRequired,
    ...(accountData ?? {}),
  };
}
