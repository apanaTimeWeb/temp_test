// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin general settings.
// FLOW: SuperadminSettingsGeneralService -> SuperadminSettingsGeneralReadRepository -> PostgreSQL (superadmin_settings_general_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSettingsGeneralInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';

export interface SuperadminSettingsGeneralRecord {
  readonly generalConfig: {
    readonly platformName: string;
    readonly platformLogoUrl: string;
    readonly faviconUrl: string;
    readonly supportEmail: string;
    readonly supportPhone: string;
    readonly currency: 'INR (₹)' | 'USD ($)' | 'AED (د.إ)' | 'EUR (€)' | 'GBP (£)';
    readonly timezone: 'Asia/Kolkata' | 'UTC' | 'America/New_York' | 'Europe/London' | 'Asia/Dubai';
    readonly defaultLanguage: 'en' | 'hi' | 'fr' | 'es' | 'de' | 'ar' | 'nl';
  };
  readonly branchDefaults: Record<string, unknown>;
  readonly securityPolicy: Record<string, unknown>;
  readonly uploadRestrictions: Record<string, unknown>;
  readonly maintenance: Record<string, unknown>;
  readonly dataRetention: Record<string, unknown>;
  readonly subscriptionGrace: Record<string, unknown>;
  readonly apiConfig: Record<string, unknown>;
  readonly gstTaxConfig?: Record<string, unknown>;
  readonly updatedAt: string;
}

const DEFAULT_SETTINGS_KEY = 'default';

@Injectable()
export class SuperadminSettingsGeneralReadRepository {
  private seededState: SuperadminSettingsGeneralRecord | null = null;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSettingsGeneralInternalException(
      'SETTINGS.GENERAL.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for general settings.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  /**
   * @description Seeds general settings strictly for offline unit test harnesses.
   */
  seed(state: SuperadminSettingsGeneralRecord | null): void {
    this.seededState = state;
    this.seeded = true;
  }

  /**
   * @description Reads persisted general settings from PostgreSQL.
   */
  async getGeneralAsync(): Promise<SuperadminSettingsGeneralRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_settings_general_records
           WHERE settings_key = $1 AND deleted_at IS NULL LIMIT 1`,
          [DEFAULT_SETTINGS_KEY],
        )) as Array<{ payload: SuperadminSettingsGeneralRecord }>;
        return rows[0]?.payload ?? null;
      } catch (err) {
        if (err instanceof SuperadminSettingsGeneralInternalException) throw err;
        throw new SuperadminSettingsGeneralInternalException(
          'SETTINGS.GENERAL.QUERY_FAILED',
          'Failed to query general settings from PostgreSQL.',
        );
      }
    }
    return this.seededState;
  }

  /**
   * @description Upserts general settings in PostgreSQL.
   */
  async saveGeneralAsync(
    state: SuperadminSettingsGeneralRecord,
  ): Promise<SuperadminSettingsGeneralRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_settings_general_records (settings_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (settings_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_SETTINGS_KEY, JSON.stringify(state)],
        );
        return state;
      } catch (err) {
        if (err instanceof SuperadminSettingsGeneralInternalException) throw err;
        throw new SuperadminSettingsGeneralInternalException(
          'SETTINGS.GENERAL.PERSIST_FAILED',
          'Failed to persist general settings in PostgreSQL.',
        );
      }
    }
    this.seededState = state;
    return state;
  }
}
