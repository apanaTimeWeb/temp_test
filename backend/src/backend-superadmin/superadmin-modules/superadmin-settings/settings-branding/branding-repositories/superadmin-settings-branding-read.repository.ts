// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin branding settings, audit logs, and outbox events.
// FLOW: SuperadminSettingsBrandingService -> SuperadminSettingsBrandingReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SETTINGS_BRANDING_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-constants/superadmin-settings-branding-constants.js';
import { SuperadminSettingsBrandingInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';
import {
  BRANDING_SELECT_COLUMNS,
  appendBrandingAuditAndOutbox,
  mapBrandingPgError,
  mapBrandingRow,
  type BrandingRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-helpers.js';
import type {
  BrandingAuditMeta,
  SuperadminSettingsBrandingRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-types/superadmin-settings-branding-types.js';

export type { BrandingAuditMeta, SuperadminSettingsBrandingRecord };

const { DEFAULT_BRANDING_KEY } = SUPERADMIN_SETTINGS_BRANDING_CONSTANTS;

@Injectable()
export class SuperadminSettingsBrandingReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSettingsBrandingInternalException(
      'SETTINGS.BRANDING.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for branding settings.',
      'errors.datasource_unavailable',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  async getBrandingAsync(): Promise<SuperadminSettingsBrandingRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${BRANDING_SELECT_COLUMNS} FROM public.superadmin_settings_branding_records WHERE branding_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_BRANDING_KEY],
      )) as BrandingRow[];
      return rows[0] ? mapBrandingRow(rows[0]) : null;
    } catch (err) {
      mapBrandingPgError(
        err,
        'SETTINGS.BRANDING.QUERY_FAILED',
        'Failed to query branding settings from PostgreSQL.',
      );
    }
  }

  async saveBrandingAsync(
    state: SuperadminSettingsBrandingRecord,
    auditMeta?: BrandingAuditMeta,
  ): Promise<SuperadminSettingsBrandingRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_settings_branding_records (
             branding_key, library_name, tagline, primary_color, accent_color,
             logo_url, logo_file_name, updated_at, deleted_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NULL)
           ON CONFLICT (branding_key) DO UPDATE SET
             library_name = EXCLUDED.library_name, tagline = EXCLUDED.tagline,
             primary_color = EXCLUDED.primary_color, accent_color = EXCLUDED.accent_color,
             logo_url = EXCLUDED.logo_url, logo_file_name = EXCLUDED.logo_file_name,
             updated_at = NOW(), deleted_at = NULL`,
          [
            DEFAULT_BRANDING_KEY,
            state.libraryName,
            state.tagline,
            state.primaryColor,
            state.accentColor,
            state.logoUrl ?? null,
            state.logoFileName ?? null,
          ],
        );
        if (auditMeta) {
          await appendBrandingAuditAndOutbox(tx, 'BRANDING_UPDATED', auditMeta, state);
        }
      });
      return state;
    } catch (err) {
      mapBrandingPgError(
        err,
        'SETTINGS.BRANDING.PERSIST_FAILED',
        'Failed to persist branding settings in PostgreSQL.',
      );
    }
  }
}
