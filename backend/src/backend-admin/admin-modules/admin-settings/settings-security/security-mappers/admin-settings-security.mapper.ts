// RESPONSIBILITY: Pure mapper for security policies, fraud alerts, and managed users (Rule 75, Rule 89).
// FLOW: repositories -> AdminSettingsSecurityMapper -> domain objects

import { Injectable } from '@nestjs/common';

import type {
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import type {
  AdminSecurityFraudAlertDbRow,
  AdminSecurityManagedUserDbRow,
  AdminSecurityPolicyDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-types/admin-settings-security.types.js';

export function maskEmailValue(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return trimmed;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  if (local.includes('***')) return trimmed;
  return `${local.slice(0, 1)}***@${domain}`;
}

export function maskIpValue(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const trimmed = ip.trim();
  if (!trimmed || trimmed.endsWith('.x') || trimmed.endsWith(':****')) return trimmed;
  const ipv4Parts = trimmed.split('.');
  if (ipv4Parts.length === 4 && ipv4Parts.every((p) => /^\d{1,3}$/.test(p))) {
    return `${ipv4Parts[0]}.${ipv4Parts[1]}.${ipv4Parts[2]}.x`;
  }
  if (trimmed.includes(':')) {
    const groups = trimmed.split(':').filter((g) => g.length > 0);
    return `${groups.slice(0, 3).join(':')}:****`;
  }
  return trimmed;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

@Injectable()
export class AdminSettingsSecurityMapper {
  /** Maps a DB policy row into a pure domain object. */
  toPolicyDomain(row: AdminSecurityPolicyDbRow): AdminSettingsSecurityPolicyDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      mfaRequired: Boolean(row.mfa_required),
      sessionTimeoutMinutes: Number(row.session_timeout_minutes),
      maxFailedAttempts: Number(row.max_failed_attempts ?? 5),
      ipAllowlist: Array.isArray(row.ip_allowlist) ? row.ip_allowlist : [],
      updatedAt: toIso(row.updated_at),
    };
  }

  /** Maps a DB fraud alert row into a pure domain object. */
  toFraudAlertDomain(row: AdminSecurityFraudAlertDbRow): AdminSettingsSecurityFraudAlertDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      branchName: row.branch_name ?? null,
      severity: row.severity,
      entityType: row.entity_type,
      actionTitle: row.action_title,
      targetEntity: row.target_entity,
      oldValue: row.old_value,
      newValue: row.new_value,
      managerName: row.manager_name,
      managerRole: row.manager_role,
      justificationNotes: row.justification_notes,
      ipAddress: maskIpValue(row.ip_address),
      createdAt: toIso(row.created_at),
    };
  }

  /** Maps a DB user row into a managed security account domain object. */
  toManagedUserDomain(row: AdminSecurityManagedUserDbRow): AdminSettingsSecurityManagedUserDomain {
    const normalizedStatus = row.status.toUpperCase() === 'LOCKED' || row.locked_at !== null ? 'LOCKED' : 'ACTIVE';
    return {
      id: row.id,
      displayName: row.display_name,
      email: maskEmailValue(row.email) ?? '',
      role: row.user_role,
      status: normalizedStatus,
      lockedAt: row.locked_at ? toIso(row.locked_at) : null,
      lockReason: row.lock_reason,
    };
  }
}
