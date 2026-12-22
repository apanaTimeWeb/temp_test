// RESPONSIBILITY: Row mappers, audit/outbox writers, and safe PG error mapping for settings-library-configuration.
// FLOW: SuperadminSettingsLibraryConfigurationReadRepository -> superadmin-settings-library-configuration-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-constants/superadmin-settings-library-configuration-constants.js';
import { LIBRARY_CONFIG_OPERATION_TO_EVENT } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-constants/superadmin-settings-library-configuration-events.constants.js';
import {
  SuperadminSettingsLibraryConfigurationConflictException,
  SuperadminSettingsLibraryConfigurationInternalException,
  SuperadminSettingsLibraryConfigurationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';
import type {
  LibraryConfigNotificationChannel,
  LibraryConfigurationAuditMeta,
  SuperadminLibraryConfigurationDefaultsRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

export const LIBRARY_CONFIG_SELECT_COLUMNS =
  'app_name, primary_color, secondary_color, logo_url, logo_file_name, grace_period, penalty_per_day, enable_late_fees, days_before, enable_auto_suspend, enable_auto_restore, upi_id, upi_qr_url, upi_qr_file_name, accept_cash, accept_upi, accept_card, accept_bank, notifications_enabled, notification_channel, notification_sender_id, library_name, library_timezone, library_currency, updated_at';

export interface LibraryConfigRow {
  readonly app_name: string; readonly primary_color: string; readonly secondary_color: string;
  readonly logo_url: string | null; readonly logo_file_name: string | null; readonly grace_period: number;
  readonly penalty_per_day: string | number; readonly enable_late_fees: boolean; readonly days_before: number;
  readonly enable_auto_suspend: boolean; readonly enable_auto_restore: boolean; readonly upi_id: string;
  readonly upi_qr_url: string | null; readonly upi_qr_file_name: string | null; readonly accept_cash: boolean;
  readonly accept_upi: boolean; readonly accept_card: boolean; readonly accept_bank: boolean;
  readonly notifications_enabled: boolean; readonly notification_channel: LibraryConfigNotificationChannel;
  readonly notification_sender_id: string | null; readonly library_name: string;
  readonly library_timezone: string; readonly library_currency: string; readonly updated_at: Date | string;
}

export interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const { DEFAULT_CONFIG_KEY, UUID_REGEX } = SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS;

export function mapLibraryConfigRow(row: LibraryConfigRow): SuperadminLibraryConfigurationDefaultsRecord {
  return {
    appName: row.app_name,
    primaryColor: row.primary_color,
    secondaryColor: row.secondary_color,
    logoUrl: row.logo_url ?? null,
    logoFileName: row.logo_file_name ?? null,
    gracePeriod: Number(row.grace_period ?? 3),
    penaltyPerDay: Number(row.penalty_per_day ?? 0),
    enableLateFees: Boolean(row.enable_late_fees),
    daysBefore: Number(row.days_before ?? 7),
    enableAutoSuspend: Boolean(row.enable_auto_suspend),
    enableAutoRestore: Boolean(row.enable_auto_restore),
    upiId: row.upi_id,
    upiQrUrl: row.upi_qr_url ?? null,
    upiQrFileName: row.upi_qr_file_name ?? null,
    acceptCash: Boolean(row.accept_cash),
    acceptUpi: Boolean(row.accept_upi),
    acceptCard: Boolean(row.accept_card),
    acceptBank: Boolean(row.accept_bank),
    notificationsEnabled: Boolean(row.notifications_enabled),
    notificationChannel: row.notification_channel ?? 'EMAIL',
    notificationSenderId: row.notification_sender_id ?? null,
    libraryName: row.library_name,
    libraryTimezone: row.library_timezone,
    libraryCurrency: row.library_currency,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function normalizeAuditMeta(meta: LibraryConfigurationAuditMeta): {
  requestId: string | null; actorRole: string; ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress = ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

async function resolveAuditableActorId(tx: SqlExecutor, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(`SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorId])) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendLibraryConfigAuditAndOutbox(
  tx: SqlExecutor,
  operation: string,
  meta: LibraryConfigurationAuditMeta,
  defaults: SuperadminLibraryConfigurationDefaultsRecord,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);
  const eventType = LIBRARY_CONFIG_OPERATION_TO_EVENT[operation] ?? 'SETTINGS.LIBRARY_CONFIG.UPDATED';
  const auditSummary = {
    appName: defaults.appName, libraryName: defaults.libraryName,
    libraryTimezone: defaults.libraryTimezone, libraryCurrency: defaults.libraryCurrency,
    notificationsEnabled: defaults.notificationsEnabled ?? true,
    notificationChannel: defaults.notificationChannel ?? 'EMAIL',
    updatedAt: defaults.updatedAt,
  };
  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'LIBRARY_CONFIGURATION', $5::text, $6::uuid, $7::jsonb, $8::inet)`,
    [randomUUID(), auditableActorId, auditMeta.actorRole, operation, DEFAULT_CONFIG_KEY, auditMeta.requestId, JSON.stringify(auditSummary), auditMeta.ipAddress],
  );
  const outboxAggregateId = auditableActorId ?? randomUUID();
  await tx.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), eventType, outboxAggregateId, JSON.stringify({ resourceId: DEFAULT_CONFIG_KEY, actorId: meta.actorId, ...auditSummary })],
  );
}

export function mapLibraryConfigPgError(err: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (err instanceof HttpException) throw err;
  const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code
    ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
  if (code === '23505') {
    throw new SuperadminSettingsLibraryConfigurationConflictException('SETTINGS.LIBRARY_CONFIG.CONFLICT', 'Library configuration record conflicts with an existing entry.', 'errors.conflict');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new SuperadminSettingsLibraryConfigurationValidationException('SETTINGS.LIBRARY_CONFIG.VALIDATION_FAILED', 'Invalid library configuration data rejected by database constraint.', 'errors.validation_failed');
  }
  if ((err as { status?: number } | null)?.status === HttpStatus.NOT_FOUND) throw err as Error;
  throw new SuperadminSettingsLibraryConfigurationInternalException(fallbackCode, fallbackMessage, 'errors.internal_error');
}
