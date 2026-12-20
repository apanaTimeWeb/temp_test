// RESPONSIBILITY: Row mappers, audit/outbox writers, and safe PG error mapping for settings-branding.
// FLOW: SuperadminSettingsBrandingReadRepository -> superadmin-settings-branding-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SETTINGS_BRANDING_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-constants/superadmin-settings-branding-constants.js';
import { BRANDING_OPERATION_TO_EVENT } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-constants/superadmin-settings-branding-events.constants.js';
import {
  SuperadminSettingsBrandingConflictException,
  SuperadminSettingsBrandingInternalException,
  SuperadminSettingsBrandingValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';
import type {
  BrandingAuditMeta,
  SuperadminSettingsBrandingRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-types/superadmin-settings-branding-types.js';

export const BRANDING_SELECT_COLUMNS =
  'library_name, tagline, primary_color, accent_color, logo_url, logo_file_name, updated_at';

export interface BrandingRow {
  readonly library_name: string;
  readonly tagline: string;
  readonly primary_color: string;
  readonly accent_color: string;
  readonly logo_url: string | null;
  readonly logo_file_name: string | null;
  readonly updated_at: Date | string;
}

export interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const { DEFAULT_BRANDING_KEY, UUID_REGEX } = SUPERADMIN_SETTINGS_BRANDING_CONSTANTS;

export function mapBrandingRow(row: BrandingRow): SuperadminSettingsBrandingRecord {
  return {
    libraryName: row.library_name,
    tagline: row.tagline,
    primaryColor: row.primary_color,
    accentColor: row.accent_color,
    logoUrl: row.logo_url ?? null,
    logoFileName: row.logo_file_name ?? null,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function normalizeAuditMeta(meta: BrandingAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

async function resolveAuditableActorId(tx: SqlExecutor, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendBrandingAuditAndOutbox(
  tx: SqlExecutor,
  operation: string,
  meta: BrandingAuditMeta,
  state: SuperadminSettingsBrandingRecord,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);
  const eventType = BRANDING_OPERATION_TO_EVENT[operation] ?? 'SETTINGS.BRANDING.UPDATED';
  const sanitizedAuditState = {
    libraryName: state.libraryName,
    tagline: state.tagline,
    primaryColor: state.primaryColor,
    accentColor: state.accentColor,
    hasLogo: Boolean(state.logoUrl),
    logoFileName: state.logoFileName ?? null,
    updatedAt: state.updatedAt,
  };

  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'BRANDING_SETTINGS', $5::text, $6::uuid, $7::jsonb, $8::inet)`,
    [randomUUID(), auditableActorId, auditMeta.actorRole, operation, DEFAULT_BRANDING_KEY, auditMeta.requestId, JSON.stringify(sanitizedAuditState), auditMeta.ipAddress],
  );
  const outboxAggregateId = auditableActorId ?? randomUUID();
  await tx.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), eventType, outboxAggregateId, JSON.stringify({ resourceId: DEFAULT_BRANDING_KEY, actorId: meta.actorId, ...sanitizedAuditState })],
  );
}

export function mapBrandingPgError(err: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (err instanceof HttpException) throw err;
  const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code
    ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
  if (code === '23505') {
    throw new SuperadminSettingsBrandingConflictException('SETTINGS.BRANDING.CONFLICT', 'Branding settings record conflicts with an existing entry.', 'errors.conflict');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new SuperadminSettingsBrandingValidationException('SETTINGS.BRANDING.VALIDATION_FAILED', 'Invalid branding settings data rejected by database constraint.', 'errors.validation_failed');
  }
  if ((err as { status?: number } | null)?.status === HttpStatus.NOT_FOUND) throw err as Error;
  throw new SuperadminSettingsBrandingInternalException(fallbackCode, fallbackMessage, 'errors.internal_error');
}
