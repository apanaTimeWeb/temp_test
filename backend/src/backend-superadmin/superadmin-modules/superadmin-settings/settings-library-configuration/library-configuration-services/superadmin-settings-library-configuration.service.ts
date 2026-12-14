// RESPONSIBILITY: Application service for settings-library-configuration: orchestrates SuperadminSettingsLibraryConfigurationReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsLibraryConfigurationCommandController | SuperadminSettingsLibraryConfigurationQueryController -> SuperadminSettingsLibraryConfigurationService -> SuperadminSettingsLibraryConfigurationReadRepository

import { randomUUID } from 'node:crypto';

import { HttpStatus, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSettingsLibraryConfigurationNotFoundException,
  SuperadminSettingsLibraryConfigurationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';
import {
  SuperadminSettingsLibraryConfigurationReadRepository,
  type SuperadminLibraryConfigurationDefaultsRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.js';

export const SuperadminLibraryConfigurationDefaultsSchema = z
  .object({
    appName: z.string().trim().min(2).max(80),
    primaryColor: z.string().trim().min(1),
    secondaryColor: z.string().trim().min(1),
    gracePeriod: z.coerce.number().int().min(0).max(365),
    penaltyPerDay: z.coerce.number().min(0).max(1000000),
    enableLateFees: z.boolean(),
    daysBefore: z.coerce.number().int().min(0).max(365),
    enableAutoSuspend: z.boolean(),
    enableAutoRestore: z.boolean(),
    upiId: z.string().trim().max(128),
    acceptCash: z.boolean(),
    acceptUpi: z.boolean(),
    acceptCard: z.boolean(),
    acceptBank: z.boolean(),
    libraryName: z.string().trim().min(2).max(120),
    libraryTimezone: z.string().trim().min(1).max(80),
    libraryCurrency: z.string().trim().min(1).max(40),
  })
  .strict();

export type SuperadminLibraryConfigurationDefaults = SuperadminLibraryConfigurationDefaultsRecord;

/**
 * superadmin-settings-library-configuration.service implementation.
 */
@Injectable()
export class SuperadminSettingsLibraryConfigurationService {
  private readonly repo: SuperadminSettingsLibraryConfigurationReadRepository;

  constructor(@Optional() repository?: SuperadminSettingsLibraryConfigurationReadRepository) {
    this.repo = repository ?? new SuperadminSettingsLibraryConfigurationReadRepository();
  }

  /**
   * @description Seeds library configuration defaults strictly for offline unit test harnesses.
   */
  seed(
    defaults: SuperadminLibraryConfigurationDefaults | null,
    activeProvidersCount = 0,
  ): void {
    this.repo.seed(defaults, activeProvidersCount);
  }

  /**
   * @description Retrieves persisted library configuration defaults.
   */
  async getDefaults(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.library_config.view', 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const defaults = await this.repo.getDefaultsAsync();
    if (!defaults) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.saveDefaultsAsync({
          appName: 'Library OS',
          primaryColor: '#4f46e5',
          secondaryColor: '#0ea5e9',
          gracePeriod: 3,
          penaltyPerDay: 20,
          enableLateFees: true,
          daysBefore: 7,
          enableAutoSuspend: true,
          enableAutoRestore: true,
          upiId: 'libraryos@upi',
          acceptCash: true,
          acceptUpi: true,
          acceptCard: true,
          acceptBank: true,
          libraryName: 'Library OS',
          libraryTimezone: 'Asia/Kolkata',
          libraryCurrency: 'INR (₹)',
          updatedAt: new Date().toISOString(),
        });
      }
      throw new SuperadminSettingsLibraryConfigurationNotFoundException(
        'SETTINGS.LIBRARY_CONFIG.NOT_FOUND',
        'No library configuration defaults have been configured yet.',
      );
    }
    return defaults;
  }

  /**
   * @description Validates and persists library configuration defaults.
   */
  async updateDefaults(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.settings.library_config.update', 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const parsed = SuperadminLibraryConfigurationDefaultsSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSettingsLibraryConfigurationValidationException(
        'SETTINGS.LIBRARY_CONFIG.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const nextDefaults: SuperadminLibraryConfigurationDefaults = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveDefaultsAsync(nextDefaults);
  }

  /**
   * @description Verifies notification channel configuration readiness from authoritative database state.
   */
  async testNotificationConnection(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }) {
    assertSuperadminActor(actor, 'superadmin.settings.library_config.update', 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const readiness = await this.repo.checkNotificationReadinessAsync();
    return {
      success: true as const,
      message: readiness.connected
        ? 'Notification connection verified'
        : 'No active notification provider configured',
      data: {
        connected: readiness.connected,
        activeProvidersCount: readiness.activeProvidersCount,
        channel: 'notifications',
        checkedAt: new Date().toISOString(),
      },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
