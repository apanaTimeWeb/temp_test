// RESPONSIBILITY: Pure mapper for admin_security_policies & admin_security_fraud_alerts (Rule 89).
// FLOW: AdminSettingsSecurityReadRepository | AdminSettingsSecurityWriteRepository -> AdminSettingsSecurityMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type {
  AdminSecurityEventCategory,
  AdminSecurityEventTone,
  AdminSettingsSecurityEventDomain,
  AdminSettingsSecurityFailedLoginDomain,
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
  AdminSettingsSecuritySessionDomain,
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
  readonly branch_name?: string | null;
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

export interface AdminSecuritySessionDbRow {
  readonly id: string;
  readonly user_id: string;
  readonly user_name: string;
  readonly user_email: string;
  readonly user_role: string;
  readonly device: string;
  readonly browser: string | null;
  readonly location: string | null;
  readonly ip_address: string | null;
  readonly last_seen_at: Date | string;
  readonly started_at: Date | string | null;
}

export interface AdminSecurityFailedLoginDbRow {
  readonly id: string;
  readonly user_id: string | null;
  readonly account: string;
  readonly ip_address: string | null;
  readonly device: string | null;
  readonly browser: string | null;
  readonly failure_reason: string | null;
  readonly occurred_at: Date | string;
}

export interface AdminSecurityManagedUserDbRow {
  readonly id: string;
  readonly display_name: string;
  readonly email: string;
  readonly user_role: string;
  readonly status: string;
  readonly locked_at: Date | string | null;
  readonly lock_reason: string | null;
}

export interface AdminSecurityAuditEventDbRow {
  readonly id: string;
  readonly operation: string;
  readonly outcome: string;
  readonly actor_name: string | null;
  readonly actor_email: string | null;
  readonly resource_type: string | null;
  readonly resource_id: string | null;
  readonly reason: string | null;
  readonly ip_address: string | null;
  readonly occurred_at: Date | string;
}

function resolveEventCategory(operation: string): AdminSecurityEventCategory {
  const upper = operation.toUpperCase();
  if (upper.includes('PASSWORD')) return 'password';
  if (upper.includes('MFA') || upper.includes('2FA') || upper.includes('TWO_FACTOR') || upper.includes('POLICY')) return '2fa';
  if (upper.includes('SESSION') || upper.includes('LOGIN') || upper.includes('LOGOUT') || upper.includes('REVOKE')) return 'session';
  return 'account';
}

function resolveEventTone(operation: string, outcome: string): AdminSecurityEventTone {
  const op = operation.toUpperCase();
  const out = outcome.toUpperCase();
  if (out.includes('FAIL') || out.includes('DENY') || op.includes('LOCK') || op.includes('REVOKE')) return 'danger';
  if (op.includes('WARN') || op.includes('OVERRIDE')) return 'warning';
  if (op.includes('UNLOCK') || op.includes('ENABLE') || op.includes('SUCCESS')) return 'success';
  return 'info';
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
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }

  toSessionDomain(row: AdminSecuritySessionDbRow, currentSessionId?: string): AdminSettingsSecuritySessionDomain {
    return {
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      userEmail: row.user_email,
      userRole: row.user_role,
      device: row.device,
      browser: row.browser,
      location: row.location,
      ipAddress: row.ip_address,
      lastSeenAt: row.last_seen_at instanceof Date ? row.last_seen_at.toISOString() : String(row.last_seen_at),
      startedAt: row.started_at ? (row.started_at instanceof Date ? row.started_at.toISOString() : String(row.started_at)) : null,
      current: Boolean(currentSessionId && row.id.toLowerCase() === currentSessionId.toLowerCase()),
    };
  }

  toFailedLoginDomain(row: AdminSecurityFailedLoginDbRow): AdminSettingsSecurityFailedLoginDomain {
    return {
      id: row.id,
      userId: row.user_id,
      account: row.account,
      ipAddress: row.ip_address,
      device: row.device,
      browser: row.browser,
      failureReason: row.failure_reason,
      occurredAt: row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
    };
  }

  toManagedUserDomain(row: AdminSecurityManagedUserDbRow): AdminSettingsSecurityManagedUserDomain {
    const normalizedStatus = row.status.toUpperCase() === 'LOCKED' || row.locked_at !== null ? 'LOCKED' : 'ACTIVE';
    return {
      id: row.id,
      displayName: row.display_name,
      email: row.email,
      role: row.user_role,
      status: normalizedStatus,
      lockedAt: row.locked_at ? (row.locked_at instanceof Date ? row.locked_at.toISOString() : String(row.locked_at)) : null,
      lockReason: row.lock_reason,
    };
  }

  toSecurityEventDomain(row: AdminSecurityAuditEventDbRow): AdminSettingsSecurityEventDomain {
    return {
      id: row.id,
      operation: row.operation,
      outcome: row.outcome,
      category: resolveEventCategory(row.operation),
      tone: resolveEventTone(row.operation, row.outcome),
      actorName: row.actor_name ?? 'System',
      actorEmail: row.actor_email,
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      reason: row.reason,
      ipAddress: row.ip_address,
      occurredAt: row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
    };
  }
}
