// RESPONSIBILITY: Types, audit metadata normalization, TX audit+outbox helper, and PG error translation for users-security-accounts.
// FLOW: SuperadminUsersSecurityAccountsGovernanceRepository -> superadmin-users-security-accounts-governance.helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import {
  SuperadminUsersSecurityAccountsConflictException,
  SuperadminUsersSecurityAccountsForbiddenException,
  SuperadminUsersSecurityAccountsInternalException,
  SuperadminUsersSecurityAccountsNotFoundException,
  SuperadminUsersSecurityAccountsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';

export interface SecurityActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface LockedAccountEntry {
  readonly userId: string; readonly locked: boolean; readonly reason: string; readonly lockedAt: string;
}

export interface TempElevationEntry {
  readonly userId: string; readonly elevatedRole: string; readonly expiresAt: string; readonly justification: string;
}

export interface PasswordResetResult {
  readonly userId: string; readonly email: string; readonly dispatched: boolean; readonly message: string;
}

export interface MfaResetResult {
  readonly userId: string; readonly mfaEnabled: boolean; readonly mfaVerified: boolean;
}

export interface SessionRevokeResult {
  readonly userId: string; readonly sessionId?: string; readonly revokedCount: number;
}

export interface SecurityAccountsRepositoryPort {
  saveLockAsync(entry: LockedAccountEntry, actor?: SecurityActorContext): Promise<LockedAccountEntry>;
  saveElevationAsync(entry: TempElevationEntry, actor?: SecurityActorContext): Promise<TempElevationEntry>;
  getLockAsync(userId: string): Promise<LockedAccountEntry | undefined>;
  getElevationAsync(userId: string): Promise<TempElevationEntry | undefined>;
  triggerPasswordResetAsync(userId: string, actor: SecurityActorContext): Promise<PasswordResetResult>;
  resetMfaAsync(userId: string, actor: SecurityActorContext): Promise<MfaResetResult>;
  revokeSessionAsync(userId: string, sessionId: string, actor: SecurityActorContext): Promise<SessionRevokeResult>;
  revokeAllSessionsAsync(userId: string, actor: SecurityActorContext): Promise<SessionRevokeResult>;
}

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SecurityTxRunner = { query(sql: string, params?: unknown[]): Promise<unknown> };

export function normalizeSecurityAuditMeta(actor?: SecurityActorContext): {
  requestId: string | null; actorRole: string; ipAddress: string | null;
} {
  const actorRole = actor?.roleId?.trim() ?? '';
  if (!actorRole) throw new SuperadminUsersSecurityAccountsForbiddenException('USERS.SECURITY_ACCOUNTS.ROLE_MISSING');
  const requestId = actor?.requestId && UUID_REGEX.test(actor.requestId) ? actor.requestId : null;
  const ipCandidate = actor?.ipAddress?.trim() || '';
  const ipAddress = ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

export async function resolveSecurityActorIdTx(tx: SecurityTxRunner, actorId?: string): Promise<string | null> {
  if (!actorId || !UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(`SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorId])) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendSecurityAuditAndOutboxTx(
  tx: SecurityTxRunner,
  params: { actor?: SecurityActorContext; operation: string; eventType: string; resourceType: string; resourceId: string; payload: Record<string, unknown> },
): Promise<void> {
  const actorUuid = await resolveSecurityActorIdTx(tx, params.actor?.actorId);
  const meta = normalizeSecurityAuditMeta(params.actor);
  await tx.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address)
     VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', $5, $6::text, $7::uuid, $8::jsonb, $9::inet)`,
    [randomUUID(), actorUuid, meta.actorRole, params.operation, params.resourceType, params.resourceId, meta.requestId, JSON.stringify(params.payload), meta.ipAddress],
  );
  const aggregateId = UUID_REGEX.test(params.resourceId) ? params.resourceId : actorUuid ?? randomUUID();
  await tx.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), params.eventType, aggregateId, JSON.stringify(params.payload)],
  );
}

export function mapSecurityPgError(error: unknown, fallbackCode: string): never {
  if (
    error instanceof SuperadminUsersSecurityAccountsNotFoundException ||
    error instanceof SuperadminUsersSecurityAccountsInternalException ||
    error instanceof SuperadminUsersSecurityAccountsValidationException ||
    error instanceof SuperadminUsersSecurityAccountsConflictException ||
    error instanceof SuperadminUsersSecurityAccountsForbiddenException
  ) {
    throw error;
  }
  const raw = error as { code?: unknown; driverError?: { code?: unknown } } | null;
  const code = typeof raw === 'object' && raw !== null ? String(raw.code ?? raw.driverError?.code ?? '') : '';
  if (code === '22P02') throw new SuperadminUsersSecurityAccountsValidationException('USERS.SECURITY_ACCOUNTS.INVALID_INPUT_FORMAT');
  if (code === '23505') throw new SuperadminUsersSecurityAccountsConflictException('USERS.SECURITY_ACCOUNTS.CONFLICT');
  if (code === '23503') throw new SuperadminUsersSecurityAccountsValidationException('USERS.SECURITY_ACCOUNTS.INVALID_REFERENCE');
  throw new SuperadminUsersSecurityAccountsInternalException(fallbackCode);
}
