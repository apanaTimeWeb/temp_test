// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin branding settings.
// FLOW: SuperadminSettingsBrandingService -> SuperadminSettingsBrandingReadRepository -> PostgreSQL (superadmin_settings_branding_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSettingsBrandingInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';

export interface SuperadminSettingsBrandingRecord {
  readonly libraryName: string;
  readonly tagline: string;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly updatedAt: string;
}

const DEFAULT_BRANDING_KEY = 'default';

@Injectable()
export class SuperadminSettingsBrandingReadRepository {
  private seededState: SuperadminSettingsBrandingRecord | null = null;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSettingsBrandingInternalException(
      'SETTINGS.BRANDING.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for branding settings.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  /**
   * @description Seeds branding settings strictly for offline unit test harnesses.
   */
  seed(state: SuperadminSettingsBrandingRecord | null): void {
    this.seededState = state;
    this.seeded = true;
  }

  /**
   * @description Reads the persisted branding settings from PostgreSQL.
   */
  async getBrandingAsync(): Promise<SuperadminSettingsBrandingRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_settings_branding_records
           WHERE branding_key = $1 AND deleted_at IS NULL LIMIT 1`,
          [DEFAULT_BRANDING_KEY],
        )) as Array<{ payload: SuperadminSettingsBrandingRecord }>;
        return rows[0]?.payload ?? null;
      } catch (err) {
        if (err instanceof SuperadminSettingsBrandingInternalException) throw err;
        throw new SuperadminSettingsBrandingInternalException(
          'SETTINGS.BRANDING.QUERY_FAILED',
          'Failed to query branding settings from PostgreSQL.',
        );
      }
    }
    return this.seededState;
  }

  /**
   * @description Upserts the branding settings in PostgreSQL.
   */
  async saveBrandingAsync(
    state: SuperadminSettingsBrandingRecord,
  ): Promise<SuperadminSettingsBrandingRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_settings_branding_records (branding_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (branding_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_BRANDING_KEY, JSON.stringify(state)],
        );
        return state;
      } catch (err) {
        if (err instanceof SuperadminSettingsBrandingInternalException) throw err;
        throw new SuperadminSettingsBrandingInternalException(
          'SETTINGS.BRANDING.PERSIST_FAILED',
          'Failed to persist branding settings in PostgreSQL.',
        );
      }
    }
    this.seededState = state;
    return state;
  }
}
