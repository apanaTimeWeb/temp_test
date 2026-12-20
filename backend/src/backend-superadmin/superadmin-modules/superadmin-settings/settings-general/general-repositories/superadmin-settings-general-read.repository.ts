// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin general settings, audit logs, and outbox events.
// FLOW: SuperadminSettingsGeneralService -> SuperadminSettingsGeneralReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SETTINGS_GENERAL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-constants/superadmin-settings-general-constants.js';
import { SuperadminSettingsGeneralInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';
import {
  GENERAL_SETTINGS_SELECT_COLUMNS,
  appendGeneralAuditAndOutbox,
  mapGeneralPgError,
  mapGeneralSettingsRow,
  type GeneralSettingsRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-helpers.js';
import type {
  GeneralSettingsAuditMeta,
  SuperadminSettingsGeneralRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

export type { GeneralSettingsAuditMeta, SuperadminSettingsGeneralRecord };

const { DEFAULT_SETTINGS_KEY } = SUPERADMIN_SETTINGS_GENERAL_CONSTANTS;

@Injectable()
export class SuperadminSettingsGeneralReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSettingsGeneralInternalException(
      'SETTINGS.GENERAL.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for general settings.',
      'errors.datasource_unavailable',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  async getGeneralAsync(): Promise<SuperadminSettingsGeneralRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${GENERAL_SETTINGS_SELECT_COLUMNS} FROM public.superadmin_settings_general_records WHERE settings_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_SETTINGS_KEY],
      )) as GeneralSettingsRow[];
      return rows[0] ? mapGeneralSettingsRow(rows[0]) : null;
    } catch (err) {
      mapGeneralPgError(err, 'SETTINGS.GENERAL.QUERY_FAILED', 'Failed to query general settings from PostgreSQL.');
    }
  }

  async saveGeneralAsync(
    state: SuperadminSettingsGeneralRecord,
    operation = 'UPDATE',
    auditMeta?: GeneralSettingsAuditMeta,
  ): Promise<SuperadminSettingsGeneralRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_settings_general_records (
             settings_key, platform_name, platform_logo_url, favicon_url, support_email,
             support_phone, currency, timezone, default_language, branch_defaults,
             security_policy, upload_restrictions, maintenance, data_retention,
             subscription_grace, api_config, gst_tax_config, updated_at, deleted_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12::jsonb, $13::jsonb, $14::jsonb, $15::jsonb, $16::jsonb, $17::jsonb, NOW(), NULL)
           ON CONFLICT (settings_key) DO UPDATE SET
             platform_name = EXCLUDED.platform_name, platform_logo_url = EXCLUDED.platform_logo_url,
             favicon_url = EXCLUDED.favicon_url, support_email = EXCLUDED.support_email,
             support_phone = EXCLUDED.support_phone, currency = EXCLUDED.currency,
             timezone = EXCLUDED.timezone, default_language = EXCLUDED.default_language,
             branch_defaults = EXCLUDED.branch_defaults, security_policy = EXCLUDED.security_policy,
             upload_restrictions = EXCLUDED.upload_restrictions, maintenance = EXCLUDED.maintenance,
             data_retention = EXCLUDED.data_retention, subscription_grace = EXCLUDED.subscription_grace,
             api_config = EXCLUDED.api_config, gst_tax_config = EXCLUDED.gst_tax_config,
             updated_at = NOW(), deleted_at = NULL`,
          [
            DEFAULT_SETTINGS_KEY,
            state.generalConfig.platformName,
            state.generalConfig.platformLogoUrl,
            state.generalConfig.faviconUrl,
            state.generalConfig.supportEmail,
            state.generalConfig.supportPhone,
            state.generalConfig.currency,
            state.generalConfig.timezone,
            state.generalConfig.defaultLanguage,
            JSON.stringify(state.branchDefaults ?? {}),
            JSON.stringify(state.securityPolicy ?? {}),
            JSON.stringify(state.uploadRestrictions ?? {}),
            JSON.stringify(state.maintenance ?? {}),
            JSON.stringify(state.dataRetention ?? {}),
            JSON.stringify(state.subscriptionGrace ?? {}),
            JSON.stringify(state.apiConfig ?? {}),
            state.gstTaxConfig ? JSON.stringify(state.gstTaxConfig) : null,
          ],
        );
        if (auditMeta) {
          await appendGeneralAuditAndOutbox(tx, operation, auditMeta, state);
        }
      });
      return state;
    } catch (err) {
      mapGeneralPgError(err, 'SETTINGS.GENERAL.PERSIST_FAILED', 'Failed to persist general settings in PostgreSQL.');
    }
  }
}
