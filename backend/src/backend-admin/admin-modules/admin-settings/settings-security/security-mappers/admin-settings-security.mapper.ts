// RESPONSIBILITY: Pure mapper for admin_security_policies & admin_security_fraud_alerts (Rule 89).
// FLOW: AdminSettingsSecurityReadRepository | AdminSettingsSecurityWriteRepository -> AdminSettingsSecurityMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type {
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';

export interface AdminSecurityPolicyDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly mfa_required: boolean;
  readonly session_timeout_minutes: number;
  readonly max_failed_attempts: number;
  readonly ip_allowlist: string[];
  readonly updated_at: Date | string;
}

export interface AdminSecurityFraudAlertDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly severity: string;
  readonly entity_type: string;
  readonly action_title: string;
  readonly target_entity: string;
  readonly old_value: string | null;
  readonly new_value: string | null;
  readonly manager_name: string;
  readonly manager_role: string;
  readonly justification_notes: string | null;
  readonly ip_address: string | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminSettingsSecurityMapper {
  toPolicyDomain(row: AdminSecurityPolicyDbRow): AdminSettingsSecurityPolicyDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      mfaRequired: Boolean(row.mfa_required),
      sessionTimeoutMinutes: Number(row.session_timeout_minutes),
      maxFailedAttempts: Number(row.max_failed_attempts ?? 5),
      ipAllowlist: Array.isArray(row.ip_allowlist) ? row.ip_allowlist : [],
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  toFraudAlertDomain(row: AdminSecurityFraudAlertDbRow): AdminSettingsSecurityFraudAlertDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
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
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
