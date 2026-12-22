// RESPONSIBILITY: Row mappers, safe JSONB parsing, audit/outbox writers, and PG error mapping for settings-general.
// FLOW: SuperadminSettingsGeneralReadRepository -> superadmin-settings-general-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SETTINGS_GENERAL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-constants/superadmin-settings-general-constants.js';
import { GENERAL_OPERATION_TO_EVENT } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-constants/superadmin-settings-general-events.constants.js';
import {
  SuperadminSettingsGeneralConflictException,
  SuperadminSettingsGeneralInternalException,
  SuperadminSettingsGeneralValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';
import type {
  GeneralCurrency,
  GeneralLanguage,
  GeneralSettingsAuditMeta,
  GeneralTimezone,
  SuperadminSettingsGeneralRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

export const GENERAL_SETTINGS_SELECT_COLUMNS =
  'platform_name, platform_logo_url, favicon_url, support_email, support_phone, currency, timezone, default_language, branch_defaults, security_policy, upload_restrictions, maintenance, data_retention, subscription_grace, api_config, gst_tax_config, updated_at';

export interface GeneralSettingsRow {
  readonly platform_name: string;
  readonly platform_logo_url: string;
  readonly favicon_url: string;
  readonly support_email: string;
  readonly support_phone: string;
  readonly currency: GeneralCurrency;
  readonly timezone: GeneralTimezone;
  readonly default_language: GeneralLanguage;
  readonly branch_defaults: Record<string, unknown> | string;
  readonly security_policy: Record<string, unknown> | string;
  readonly upload_restrictions: Record<string, unknown> | string;
  readonly maintenance: Record<string, unknown> | string;
  readonly data_retention: Record<string, unknown> | string;
  readonly subscription_grace: Record<string, unknown> | string;
  readonly api_config: Record<string, unknown> | string;
  readonly gst_tax_config: Record<string, unknown> | string | null;
  readonly updated_at: Date | string;
}

export interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const { DEFAULT_SETTINGS_KEY, UUID_REGEX } = SUPERADMIN_SETTINGS_GENERAL_CONSTANTS;

export function parseJsonObject(val: Record<string, unknown> | string | null | undefined): Record<string, unknown> {
  if (val == null) return {};
  if (typeof val === 'string') {
    try {
      const parsed: unknown = JSON.parse(val);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return val;
}

export function mapGeneralSettingsRow(row: GeneralSettingsRow): SuperadminSettingsGeneralRecord {
  return {
    generalConfig: {
      platformName: row.platform_name,
      platformLogoUrl: row.platform_logo_url,
      faviconUrl: row.favicon_url,
      supportEmail: row.support_email,
      supportPhone: row.support_phone,
      currency: row.currency,
      timezone: row.timezone,
      defaultLanguage: row.default_language,
    },
    branchDefaults: parseJsonObject(row.branch_defaults),
    securityPolicy: parseJsonObject(row.security_policy),
    uploadRestrictions: parseJsonObject(row.upload_restrictions),
    maintenance: parseJsonObject(row.maintenance),
    dataRetention: parseJsonObject(row.data_retention),
    subscriptionGrace: parseJsonObject(row.subscription_grace),
    apiConfig: parseJsonObject(row.api_config),
    ...(row.gst_tax_config != null ? { gstTaxConfig: parseJsonObject(row.gst_tax_config) } : {}),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function normalizeAuditMeta(meta: GeneralSettingsAuditMeta): {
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

export async function appendGeneralAuditAndOutbox(
  tx: SqlExecutor,
  operation: string,
  meta: GeneralSettingsAuditMeta,
  state: SuperadminSettingsGeneralRecord,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);
  const eventType = GENERAL_OPERATION_TO_EVENT[operation] ?? 'SETTINGS.GENERAL.UPDATED';
  const auditSummary = {
    platformName: state.generalConfig.platformName,
    currency: state.generalConfig.currency,
    timezone: state.generalConfig.timezone,
    defaultLanguage: state.generalConfig.defaultLanguage,
    maintenanceEnabled: Boolean(state.maintenance?.enabled),
    updatedAt: state.updatedAt,
  };
  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'GENERAL_SETTINGS', $5::text, $6::uuid, $7::jsonb, $8::inet)`,
    [randomUUID(), auditableActorId, auditMeta.actorRole, operation, DEFAULT_SETTINGS_KEY, auditMeta.requestId, JSON.stringify(auditSummary), auditMeta.ipAddress],
  );
  const outboxAggregateId = auditableActorId ?? randomUUID();
  await tx.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), eventType, outboxAggregateId, JSON.stringify({ resourceId: DEFAULT_SETTINGS_KEY, actorId: meta.actorId, ...auditSummary })],
  );
}

export function mapGeneralPgError(err: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (err instanceof HttpException) throw err;
  const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code
    ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
  if (code === '23505') {
    throw new SuperadminSettingsGeneralConflictException('SETTINGS.GENERAL.CONFLICT', 'General settings record conflicts with an existing entry.', 'errors.conflict');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new SuperadminSettingsGeneralValidationException('SETTINGS.GENERAL.VALIDATION_FAILED', 'Invalid general settings data rejected by database constraint.', 'errors.validation_failed');
  }
  if ((err as { status?: number } | null)?.status === HttpStatus.NOT_FOUND) throw err as Error;
  throw new SuperadminSettingsGeneralInternalException(fallbackCode, fallbackMessage, 'errors.internal_error');
}
