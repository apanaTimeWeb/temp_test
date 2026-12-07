// RESPONSIBILITY: Pure mapper for admin_security_policies & admin_security_fraud_alerts (Rule 89).
import { Injectable } from '@nestjs/common';
import type {
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityPolicyDomain,
} from '../security-domain/admin-settings-security.domain.ts';

export interface AdminSecurityPolicyDbRow {
  readonly id: string;
  readonly gym_id: string;
  readonly two_factor_required: boolean;
  readonly session_timeout_minutes: number;
  readonly ip_whitelist_enabled: boolean;
  readonly blocked_ips: string[];
  readonly updated_at: Date | string;
}

export interface AdminSecurityFraudAlertDbRow {
  readonly id: string;
  readonly gym_id: string;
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
      gymId: row.gym_id,
      twoFactorRequired: Boolean(row.two_factor_required),
      sessionTimeoutMinutes: Number(row.session_timeout_minutes),
      ipWhitelistEnabled: Boolean(row.ip_whitelist_enabled),
      blockedIps: Array.isArray(row.blocked_ips) ? row.blocked_ips : [],
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  toFraudAlertDomain(row: AdminSecurityFraudAlertDbRow): AdminSettingsSecurityFraudAlertDomain {
    return {
      id: row.id,
      gymId: row.gym_id,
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
