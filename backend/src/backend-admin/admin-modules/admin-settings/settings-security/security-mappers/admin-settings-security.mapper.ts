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
      ipAddress: row.ip_address,
      createdAt: toIso(row.created_at),
    };
  }

  /** Maps a DB user row into a managed security account domain object. */
  toManagedUserDomain(row: AdminSecurityManagedUserDbRow): AdminSettingsSecurityManagedUserDomain {
    const normalizedStatus = row.status.toUpperCase() === 'LOCKED' || row.locked_at !== null ? 'LOCKED' : 'ACTIVE';
    return {
      id: row.id,
      displayName: row.display_name,
      email: row.email,
      role: row.user_role,
      status: normalizedStatus,
      lockedAt: row.locked_at ? toIso(row.locked_at) : null,
      lockReason: row.lock_reason,
    };
  }
}
