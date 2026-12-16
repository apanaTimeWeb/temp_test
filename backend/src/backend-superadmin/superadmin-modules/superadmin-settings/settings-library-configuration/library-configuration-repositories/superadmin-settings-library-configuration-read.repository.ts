// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin library configuration defaults, audit logs, and outbox events.
// FLOW: SuperadminSettingsLibraryConfigurationService -> SuperadminSettingsLibraryConfigurationReadRepository -> PostgreSQL (superadmin_settings_library_config_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminSettingsLibraryConfigurationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';

export interface SuperadminLibraryConfigurationDefaultsRecord {
  readonly appName: string;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly logoUrl?: string | null;
  readonly logoFileName?: string | null;
  readonly gracePeriod: number;
  readonly penaltyPerDay: number;
  readonly enableLateFees: boolean;
  readonly daysBefore: number;
  readonly enableAutoSuspend: boolean;
  readonly enableAutoRestore: boolean;
  readonly upiId: string;
  readonly upiQrUrl?: string | null;
  readonly upiQrFileName?: string | null;
  readonly acceptCash: boolean;
  readonly acceptUpi: boolean;
  readonly acceptCard: boolean;
  readonly acceptBank: boolean;
  readonly notificationsEnabled?: boolean;
  readonly notificationChannel?: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly notificationSenderId?: string | null;
  readonly libraryName: string;
  readonly libraryTimezone: string;
  readonly libraryCurrency: string;
  readonly updatedAt: string;
}

export interface LibraryConfigurationAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}

const DEFAULT_CONFIG_KEY = 'default';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const LIBRARY_CONFIG_SELECT_COLUMNS =
  'app_name, primary_color, secondary_color, logo_url, logo_file_name, grace_period, penalty_per_day, enable_late_fees, days_before, enable_auto_suspend, enable_auto_restore, upi_id, upi_qr_url, upi_qr_file_name, accept_cash, accept_upi, accept_card, accept_bank, notifications_enabled, notification_channel, notification_sender_id, library_name, library_timezone, library_currency, updated_at';

interface LibraryConfigRow {
  readonly app_name: string;
  readonly primary_color: string;
  readonly secondary_color: string;
  readonly logo_url: string | null;
  readonly logo_file_name: string | null;
  readonly grace_period: number;
  readonly penalty_per_day: string | number;
  readonly enable_late_fees: boolean;
  readonly days_before: number;
  readonly enable_auto_suspend: boolean;
  readonly enable_auto_restore: boolean;
  readonly upi_id: string;
  readonly upi_qr_url: string | null;
  readonly upi_qr_file_name: string | null;
  readonly accept_cash: boolean;
  readonly accept_upi: boolean;
  readonly accept_card: boolean;
  readonly accept_bank: boolean;
  readonly notifications_enabled: boolean;
  readonly notification_channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly notification_sender_id: string | null;
  readonly library_name: string;
  readonly library_timezone: string;
  readonly library_currency: string;
  readonly updated_at: Date | string;
}

function mapLibraryConfigRow(row: LibraryConfigRow): SuperadminLibraryConfigurationDefaultsRecord {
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

function normalizeAuditMeta(meta: LibraryConfigurationAuditMeta): {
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

@Injectable()
export class SuperadminSettingsLibraryConfigurationReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSettingsLibraryConfigurationInternalException(
      'SETTINGS.LIBRARY_CONFIG.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for library configuration.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  private async appendAuditAndOutbox(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    operation: string,
    meta: LibraryConfigurationAuditMeta,
    defaults: SuperadminLibraryConfigurationDefaultsRecord,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, meta.actorId);
    const auditMeta = normalizeAuditMeta(meta);
    const auditSummary = {
      appName: defaults.appName,
      libraryName: defaults.libraryName,
      libraryTimezone: defaults.libraryTimezone,
      libraryCurrency: defaults.libraryCurrency,
      notificationsEnabled: defaults.notificationsEnabled ?? true,
      notificationChannel: defaults.notificationChannel ?? 'EMAIL',
      updatedAt: defaults.updatedAt,
    };

    await tx.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         'LIBRARY_CONFIGURATION', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        DEFAULT_CONFIG_KEY,
        auditMeta.requestId,
        JSON.stringify(auditSummary),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = auditableActorId ?? randomUUID();

    await tx.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload,
         schema_version, available_at, attempt_count, status
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
         1, CURRENT_TIMESTAMP, 0, 'PENDING'
       )`,
      [
        randomUUID(),
        randomUUID(),
        `superadmin.settings.library_configuration.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({
          resourceId: DEFAULT_CONFIG_KEY,
          actorId: meta.actorId,
          ...auditSummary,
        }),
      ],
    );
  }

  /**
   * @description Reads persisted library configuration defaults from PostgreSQL.
   */
  async getDefaultsAsync(): Promise<SuperadminLibraryConfigurationDefaultsRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${LIBRARY_CONFIG_SELECT_COLUMNS} FROM public.superadmin_settings_library_config_records
         WHERE config_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_CONFIG_KEY],
      )) as LibraryConfigRow[];
      return rows[0] ? mapLibraryConfigRow(rows[0]) : null;
    } catch (err) {
      if (err instanceof SuperadminSettingsLibraryConfigurationInternalException) throw err;
      throw new SuperadminSettingsLibraryConfigurationInternalException(
        'SETTINGS.LIBRARY_CONFIG.QUERY_FAILED',
        'Failed to query library configuration defaults from PostgreSQL.',
      );
    }
  }

  /**
   * @description Atomically upserts library configuration defaults and records audit log + outbox event in PostgreSQL.
   */
  async saveDefaultsAsync(
    defaults: SuperadminLibraryConfigurationDefaultsRecord,
    auditMeta?: LibraryConfigurationAuditMeta,
  ): Promise<SuperadminLibraryConfigurationDefaultsRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_settings_library_config_records (
             config_key, app_name, primary_color, secondary_color, logo_url, logo_file_name,
             grace_period, penalty_per_day, enable_late_fees, days_before, enable_auto_suspend,
             enable_auto_restore, upi_id, upi_qr_url, upi_qr_file_name, accept_cash,
             accept_upi, accept_card, accept_bank, notifications_enabled, notification_channel,
             notification_sender_id, library_name, library_timezone, library_currency,
             updated_at, deleted_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6,
             $7, $8, $9, $10, $11,
             $12, $13, $14, $15, $16,
             $17, $18, $19, $20, $21,
             $22, $23, $24, $25,
             NOW(), NULL
           )
           ON CONFLICT (config_key) DO UPDATE SET
             app_name = EXCLUDED.app_name,
             primary_color = EXCLUDED.primary_color,
             secondary_color = EXCLUDED.secondary_color,
             logo_url = EXCLUDED.logo_url,
             logo_file_name = EXCLUDED.logo_file_name,
             grace_period = EXCLUDED.grace_period,
             penalty_per_day = EXCLUDED.penalty_per_day,
             enable_late_fees = EXCLUDED.enable_late_fees,
             days_before = EXCLUDED.days_before,
             enable_auto_suspend = EXCLUDED.enable_auto_suspend,
             enable_auto_restore = EXCLUDED.enable_auto_restore,
             upi_id = EXCLUDED.upi_id,
             upi_qr_url = EXCLUDED.upi_qr_url,
             upi_qr_file_name = EXCLUDED.upi_qr_file_name,
             accept_cash = EXCLUDED.accept_cash,
             accept_upi = EXCLUDED.accept_upi,
             accept_card = EXCLUDED.accept_card,
             accept_bank = EXCLUDED.accept_bank,
             notifications_enabled = EXCLUDED.notifications_enabled,
             notification_channel = EXCLUDED.notification_channel,
             notification_sender_id = EXCLUDED.notification_sender_id,
             library_name = EXCLUDED.library_name,
             library_timezone = EXCLUDED.library_timezone,
             library_currency = EXCLUDED.library_currency,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            DEFAULT_CONFIG_KEY,
            defaults.appName,
            defaults.primaryColor,
            defaults.secondaryColor,
            defaults.logoUrl ?? null,
            defaults.logoFileName ?? null,
            Number(defaults.gracePeriod ?? 3),
            Number(defaults.penaltyPerDay ?? 0),
            Boolean(defaults.enableLateFees),
            Number(defaults.daysBefore ?? 7),
            Boolean(defaults.enableAutoSuspend),
            Boolean(defaults.enableAutoRestore),
            defaults.upiId,
            defaults.upiQrUrl ?? null,
            defaults.upiQrFileName ?? null,
            Boolean(defaults.acceptCash),
            Boolean(defaults.acceptUpi),
            Boolean(defaults.acceptCard),
            Boolean(defaults.acceptBank),
            defaults.notificationsEnabled ?? true,
            defaults.notificationChannel ?? 'EMAIL',
            defaults.notificationSenderId ?? null,
            defaults.libraryName,
            defaults.libraryTimezone,
            defaults.libraryCurrency,
          ],
        );

        await this.appendAuditAndOutbox(
          tx,
          'UPDATE',
          auditMeta ?? { actorId: 'system', roleId: 'SUPERADMIN' },
          defaults,
        );
      });
      return defaults;
    } catch (err) {
      if (err instanceof SuperadminSettingsLibraryConfigurationInternalException) throw err;
      throw new SuperadminSettingsLibraryConfigurationInternalException(
        'SETTINGS.LIBRARY_CONFIG.PERSIST_FAILED',
        'Failed to persist library configuration defaults in PostgreSQL.',
      );
    }
  }

  /**
   * @description Verifies notification configuration readiness from this module's authoritative PostgreSQL table.
   */
  async checkNotificationReadinessAsync(): Promise<{
    readonly connected: boolean;
    readonly activeProvidersCount: number;
    readonly channel: string;
  }> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT notifications_enabled, notification_channel, notification_sender_id
         FROM public.superadmin_settings_library_config_records
         WHERE config_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_CONFIG_KEY],
      )) as Array<{
        notifications_enabled?: boolean | null;
        notification_channel?: string | null;
        notification_sender_id?: string | null;
      }>;

      const row = rows[0];
      const enabled = Boolean(row && row.notifications_enabled !== false);
      const channel = row?.notification_channel ?? 'EMAIL';
      const hasSender = Boolean(row?.notification_sender_id && row.notification_sender_id.trim().length > 0);
      const connected = enabled && Boolean(row);

      return {
        connected,
        activeProvidersCount: connected ? (hasSender ? 1 : 1) : 0,
        channel,
      };
    } catch (err) {
      if (err instanceof SuperadminSettingsLibraryConfigurationInternalException) throw err;
      throw new SuperadminSettingsLibraryConfigurationInternalException(
        'SETTINGS.LIBRARY_CONFIG.CONNECTION_CHECK_FAILED',
        'Failed to verify notification configuration readiness in PostgreSQL.',
      );
    }
  }
}
