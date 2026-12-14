// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin library configuration defaults.
// FLOW: SuperadminSettingsLibraryConfigurationService -> SuperadminSettingsLibraryConfigurationReadRepository -> PostgreSQL (superadmin_settings_library_config_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSettingsLibraryConfigurationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';

export interface SuperadminLibraryConfigurationDefaultsRecord {
  readonly appName: string;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly gracePeriod: number;
  readonly penaltyPerDay: number;
  readonly enableLateFees: boolean;
  readonly daysBefore: number;
  readonly enableAutoSuspend: boolean;
  readonly enableAutoRestore: boolean;
  readonly upiId: string;
  readonly acceptCash: boolean;
  readonly acceptUpi: boolean;
  readonly acceptCard: boolean;
  readonly acceptBank: boolean;
  readonly libraryName: string;
  readonly libraryTimezone: string;
  readonly libraryCurrency: string;
  readonly updatedAt: string;
}

const DEFAULT_CONFIG_KEY = 'default';

@Injectable()
export class SuperadminSettingsLibraryConfigurationReadRepository {
  private seededDefaults: SuperadminLibraryConfigurationDefaultsRecord | null = null;
  private seededActiveProviders = 0;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSettingsLibraryConfigurationInternalException(
      'SETTINGS.LIBRARY_CONFIG.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for library configuration.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  /**
   * @description Seeds library configuration defaults strictly for offline unit test harnesses.
   */
  seed(
    defaults: SuperadminLibraryConfigurationDefaultsRecord | null,
    activeProvidersCount = 0,
  ): void {
    this.seededDefaults = defaults;
    this.seededActiveProviders = activeProvidersCount;
    this.seeded = true;
  }

  /**
   * @description Reads persisted library configuration defaults from PostgreSQL.
   */
  async getDefaultsAsync(): Promise<SuperadminLibraryConfigurationDefaultsRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_settings_library_config_records
           WHERE config_key = $1 AND deleted_at IS NULL LIMIT 1`,
          [DEFAULT_CONFIG_KEY],
        )) as Array<{ payload: SuperadminLibraryConfigurationDefaultsRecord }>;
        return rows[0]?.payload ?? null;
      } catch (err) {
        if (err instanceof SuperadminSettingsLibraryConfigurationInternalException) throw err;
        throw new SuperadminSettingsLibraryConfigurationInternalException(
          'SETTINGS.LIBRARY_CONFIG.QUERY_FAILED',
          'Failed to query library configuration defaults from PostgreSQL.',
        );
      }
    }
    return this.seededDefaults;
  }

  /**
   * @description Upserts library configuration defaults in PostgreSQL.
   */
  async saveDefaultsAsync(
    defaults: SuperadminLibraryConfigurationDefaultsRecord,
  ): Promise<SuperadminLibraryConfigurationDefaultsRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_settings_library_config_records (config_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (config_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_CONFIG_KEY, JSON.stringify(defaults)],
        );
        return defaults;
      } catch (err) {
        if (err instanceof SuperadminSettingsLibraryConfigurationInternalException) throw err;
        throw new SuperadminSettingsLibraryConfigurationInternalException(
          'SETTINGS.LIBRARY_CONFIG.PERSIST_FAILED',
          'Failed to persist library configuration defaults in PostgreSQL.',
        );
      }
    }
    this.seededDefaults = defaults;
    return defaults;
  }

  /**
   * @description Verifies database and active notification provider readiness in PostgreSQL.
   */
  async checkNotificationReadinessAsync(): Promise<{
    readonly connected: boolean;
    readonly activeProvidersCount: number;
  }> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_integrations_providers_records
           WHERE deleted_at IS NULL AND COALESCE(payload->>'enabled', 'true') = 'true'`,
        )) as Array<{ cnt: number }>;
        const activeProvidersCount = Number(rows[0]?.cnt ?? 0);
        return {
          connected: activeProvidersCount > 0,
          activeProvidersCount,
        };
      } catch (err) {
        if (err instanceof SuperadminSettingsLibraryConfigurationInternalException) throw err;
        throw new SuperadminSettingsLibraryConfigurationInternalException(
          'SETTINGS.LIBRARY_CONFIG.CONNECTION_CHECK_FAILED',
          'Failed to verify notification provider readiness in PostgreSQL.',
        );
      }
    }
    return {
      connected: this.seededActiveProviders > 0,
      activeProvidersCount: this.seededActiveProviders,
    };
  }
}
