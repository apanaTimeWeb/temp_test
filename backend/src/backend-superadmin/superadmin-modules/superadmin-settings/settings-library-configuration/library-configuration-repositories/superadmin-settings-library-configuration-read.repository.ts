// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin library configuration defaults, audit logs, and outbox events.
// FLOW: SuperadminSettingsLibraryConfigurationService -> SuperadminSettingsLibraryConfigurationReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-constants/superadmin-settings-library-configuration-constants.js';
import { SuperadminSettingsLibraryConfigurationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';
import {
  LIBRARY_CONFIG_SELECT_COLUMNS,
  appendLibraryConfigAuditAndOutbox,
  mapLibraryConfigPgError,
  mapLibraryConfigRow,
  type LibraryConfigRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-helpers.js';
import type {
  LibraryConfigurationAuditMeta,
  NotificationReadinessResult,
  SuperadminLibraryConfigurationDefaultsRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

export type { LibraryConfigurationAuditMeta, SuperadminLibraryConfigurationDefaultsRecord };

const { DEFAULT_CONFIG_KEY } = SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS;

@Injectable()
export class SuperadminSettingsLibraryConfigurationReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSettingsLibraryConfigurationInternalException(
      'SETTINGS.LIBRARY_CONFIG.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for library configuration.',
      'errors.datasource_unavailable',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  async getDefaultsAsync(): Promise<SuperadminLibraryConfigurationDefaultsRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${LIBRARY_CONFIG_SELECT_COLUMNS} FROM public.superadmin_settings_library_config_records WHERE config_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_CONFIG_KEY],
      )) as LibraryConfigRow[];
      return rows[0] ? mapLibraryConfigRow(rows[0]) : null;
    } catch (err) {
      mapLibraryConfigPgError(err, 'SETTINGS.LIBRARY_CONFIG.QUERY_FAILED', 'Failed to query library configuration defaults from PostgreSQL.');
    }
  }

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
           ) VALUES (
             $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
             $17, $18, $19, $20, $21, $22, $23, $24, $25, NOW(), NULL
           ) ON CONFLICT (config_key) DO UPDATE SET
             app_name = EXCLUDED.app_name, primary_color = EXCLUDED.primary_color,
             secondary_color = EXCLUDED.secondary_color, logo_url = EXCLUDED.logo_url,
             logo_file_name = EXCLUDED.logo_file_name, grace_period = EXCLUDED.grace_period,
             penalty_per_day = EXCLUDED.penalty_per_day, enable_late_fees = EXCLUDED.enable_late_fees,
             days_before = EXCLUDED.days_before, enable_auto_suspend = EXCLUDED.enable_auto_suspend,
             enable_auto_restore = EXCLUDED.enable_auto_restore, upi_id = EXCLUDED.upi_id,
             upi_qr_url = EXCLUDED.upi_qr_url, upi_qr_file_name = EXCLUDED.upi_qr_file_name,
             accept_cash = EXCLUDED.accept_cash, accept_upi = EXCLUDED.accept_upi,
             accept_card = EXCLUDED.accept_card, accept_bank = EXCLUDED.accept_bank,
             notifications_enabled = EXCLUDED.notifications_enabled,
             notification_channel = EXCLUDED.notification_channel,
             notification_sender_id = EXCLUDED.notification_sender_id,
             library_name = EXCLUDED.library_name, library_timezone = EXCLUDED.library_timezone,
             library_currency = EXCLUDED.library_currency, updated_at = NOW(), deleted_at = NULL`,
          [
            DEFAULT_CONFIG_KEY, defaults.appName, defaults.primaryColor, defaults.secondaryColor,
            defaults.logoUrl ?? null, defaults.logoFileName ?? null,
            Number(defaults.gracePeriod ?? 3), Number(defaults.penaltyPerDay ?? 0),
            Boolean(defaults.enableLateFees), Number(defaults.daysBefore ?? 7),
            Boolean(defaults.enableAutoSuspend), Boolean(defaults.enableAutoRestore),
            defaults.upiId, defaults.upiQrUrl ?? null, defaults.upiQrFileName ?? null,
            Boolean(defaults.acceptCash), Boolean(defaults.acceptUpi),
            Boolean(defaults.acceptCard), Boolean(defaults.acceptBank),
            defaults.notificationsEnabled ?? true, defaults.notificationChannel ?? 'EMAIL',
            defaults.notificationSenderId ?? null, defaults.libraryName,
            defaults.libraryTimezone, defaults.libraryCurrency,
          ],
        );
        if (auditMeta) {
          await appendLibraryConfigAuditAndOutbox(tx, 'LIBRARY_CONFIG_UPDATED', auditMeta, defaults);
        }
      });
      return defaults;
    } catch (err) {
      mapLibraryConfigPgError(err, 'SETTINGS.LIBRARY_CONFIG.PERSIST_FAILED', 'Failed to persist library configuration defaults in PostgreSQL.');
    }
  }

  async checkNotificationReadinessAsync(): Promise<NotificationReadinessResult> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT notifications_enabled, notification_channel, notification_sender_id
         FROM public.superadmin_settings_library_config_records WHERE config_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_CONFIG_KEY],
      )) as Array<{ notifications_enabled?: boolean | null; notification_channel?: string | null; notification_sender_id?: string | null }>;
      const row = rows[0];
      const enabled = Boolean(row && row.notifications_enabled !== false);
      const channel = row?.notification_channel ?? 'EMAIL';
      const hasSender = Boolean(row?.notification_sender_id && row.notification_sender_id.trim().length > 0);
      const connected = enabled && Boolean(row);
      return { connected, activeProvidersCount: connected && hasSender ? 1 : 0, channel };
    } catch (err) {
      mapLibraryConfigPgError(err, 'SETTINGS.LIBRARY_CONFIG.CONNECTION_CHECK_FAILED', 'Failed to verify notification configuration readiness in PostgreSQL.');
    }
  }
}
