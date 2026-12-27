// RESPONSIBILITY: Pure mapper for security sessions, failed logins, audit events, and PG error-code extraction (Rule 75, Rule 89).
// FLOW: repositories | service -> AdminSettingsSecurityEventMapper -> domain objects

import { Injectable } from '@nestjs/common';

import {
  maskEmailValue,
  maskIpValue,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type {
  AdminSecurityEventCategory,
  AdminSecurityEventTone,
  AdminSettingsSecurityEventDomain,
  AdminSettingsSecurityFailedLoginDomain,
  AdminSettingsSecuritySessionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import type {
  AdminSecurityAuditEventDbRow,
  AdminSecurityFailedLoginDbRow,
  AdminSecuritySessionDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-types/admin-settings-security.types.js';

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

/** Extracts a PostgreSQL error code from direct or TypeORM driverError shapes. */
export function extractSecurityPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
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
  if (op.includes('UNLOCK') || op.includes('ENABLE')) return 'success';
  if (out.includes('FAIL') || out.includes('DENY') || op.includes('LOCK') || op.includes('REVOKE')) return 'danger';
  if (op.includes('WARN') || op.includes('OVERRIDE')) return 'warning';
  if (op.includes('SUCCESS')) return 'success';
  return 'info';
}

@Injectable()
export class AdminSettingsSecurityEventMapper {
  /** Maps a DB session row into a security session domain object. */
  toSessionDomain(row: AdminSecuritySessionDbRow, currentSessionId?: string): AdminSettingsSecuritySessionDomain {
    return {
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      userEmail: maskEmailValue(row.user_email) ?? '',
      userRole: row.user_role,
      device: row.device,
      browser: row.browser,
      location: row.location,
      ipAddress: maskIpValue(row.ip_address),
      lastSeenAt: toIso(row.last_seen_at),
      startedAt: row.started_at ? toIso(row.started_at) : null,
      current: Boolean(currentSessionId && row.id.toLowerCase() === currentSessionId.toLowerCase()),
    };
  }

  /** Maps a DB login attempt row into a failed login domain object. */
  toFailedLoginDomain(row: AdminSecurityFailedLoginDbRow): AdminSettingsSecurityFailedLoginDomain {
    return {
      id: row.id,
      userId: row.user_id,
      account: row.account.includes('@') ? (maskEmailValue(row.account) ?? row.account) : row.account,
      ipAddress: maskIpValue(row.ip_address),
      device: row.device,
      browser: row.browser,
      location: row.location ?? null,
      failureReason: row.failure_reason,
      occurredAt: toIso(row.occurred_at),
    };
  }

  /** Maps a DB audit log row into a categorized security event domain object. */
  toSecurityEventDomain(row: AdminSecurityAuditEventDbRow): AdminSettingsSecurityEventDomain {
    return {
      id: row.id,
      operation: row.operation,
      outcome: row.outcome,
      category: resolveEventCategory(row.operation),
      tone: resolveEventTone(row.operation, row.outcome),
      actorName: row.actor_name ?? 'System',
      actorEmail: maskEmailValue(row.actor_email),
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      reason: row.reason,
      ipAddress: maskIpValue(row.ip_address),
      occurredAt: toIso(row.occurred_at),
    };
  }
}
