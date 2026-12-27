// RESPONSIBILITY: Pure security row mapping and atomic audit+outbox helper for users-directory security repository (Rule 75 <= 120L).
// FLOW: SuperadminUsersDirectorySecurityRepository -> superadmin-users-directory-security.helpers.ts

import { randomUUID } from 'node:crypto';

import { resolveAuditableActorIdTx } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-provisioning.helpers.js';
import {
  normalizeAuditMeta,
  type TxQueryRunner,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.helpers.js';
import type {
  DirectoryUserLoginAttemptItem,
  DirectoryUserSecurityDetail,
  DirectoryUserSessionItem,
  UsersDirectoryActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export function unwrapSecurityRows<T>(raw: unknown): T[] {
  return (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : Array.isArray(raw) ? raw : []) as T[];
}

const toIso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : '');

export function mapUserSecurityDetail(
  userRow: Record<string, unknown>,
  sessionRows: Record<string, unknown>[],
  attemptRows: Record<string, unknown>[],
): DirectoryUserSecurityDetail {
  const rawStatus = String(userRow.status ?? 'ACTIVE').toUpperCase();
  const isLocked = rawStatus === 'LOCKED' || Boolean(userRow.lock_flag);
  const status = isLocked ? 'Locked' : rawStatus === 'SUSPENDED' ? 'Suspended' : 'Active';
  const activeSessions: DirectoryUserSessionItem[] = sessionRows.map((s) => ({
    sessionId: String(s.session_id ?? ''),
    device: String(s.device ?? 'Web Browser'),
    startedAt: toIso(s.started_at),
    lastSeenAt: toIso(s.last_seen_at),
    ...(s.expires_at ? { expiresAt: toIso(s.expires_at) } : {}),
  }));
  const loginHistory: DirectoryUserLoginAttemptItem[] = attemptRows.map((la) => ({
    id: String(la.id ?? ''),
    timestamp: toIso(la.occurred_at),
    ip: String(la.ip ?? 'Internal Audit'),
    device: String(la.device ?? 'Console'),
    browser: String(la.browser ?? 'Web'),
    location: la.location ? String(la.location) : '—',
    status: la.status === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
    ...(la.failure_reason ? { failureReason: String(la.failure_reason) } : {}),
  }));
  return {
    userId: String(userRow.id),
    email: String(userRow.email ?? ''),
    displayName: String(userRow.display_name ?? ''),
    status,
    isLocked,
    ...(userRow.lock_reason ? { lockReason: String(userRow.lock_reason) } : {}),
    mfaEnabled: Boolean(userRow.mfa_enabled),
    isTemporaryPassword: Boolean(userRow.is_temporary_password),
    activeSessions,
    loginHistory,
  };
}

export async function appendSecurityAuditAndOutboxTx(
  tx: TxQueryRunner,
  opts: {
    actor: UsersDirectoryActorContext;
    operation: string;
    eventType: string;
    resourceType: string;
    resourceId: string;
    aggregateId: string;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  const actorUuid = await resolveAuditableActorIdTx(tx, opts.actor.actorId);
  const meta = normalizeAuditMeta(opts.actor);
  await tx.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address)
     VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', $5, $6::text, $7::uuid, $8::jsonb, $9::inet)`,
    [randomUUID(), actorUuid, meta.actorRole, opts.operation, opts.resourceType, opts.resourceId, meta.requestId, JSON.stringify(opts.payload), meta.ipAddress],
  );
  await tx.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), opts.eventType, opts.aggregateId, JSON.stringify(opts.payload)],
  );
}
