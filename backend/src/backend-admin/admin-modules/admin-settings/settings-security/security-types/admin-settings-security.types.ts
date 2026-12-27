// RESPONSIBILITY: Isolated types for admin settings security repositories, audit logs, outbox events, and DB rows.
// FLOW: service | repositories | mappers -> admin-settings-security.types.ts

export interface AdminSettingsSecurityActor {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface UpsertSecurityPolicyInput {
  readonly libraryId: string;
  readonly mfaRequired: boolean;
  readonly sessionTimeoutMinutes: number;
  readonly maxFailedAttempts: number;
  readonly ipAllowlist: string[];
}

export interface UpdateUserLockStatusInput {
  readonly libraryId: string;
  readonly targetUserId: string;
  readonly status: 'ACTIVE' | 'LOCKED';
  readonly reason?: string;
}

export interface AdminSettingsSecurityAuditInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason?: string | null;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface AdminSettingsSecurityOutboxInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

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
  readonly location?: string | null;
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
