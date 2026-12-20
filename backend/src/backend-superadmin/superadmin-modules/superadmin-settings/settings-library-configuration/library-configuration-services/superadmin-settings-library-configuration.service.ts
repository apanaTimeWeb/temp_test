// RESPONSIBILITY: Application service for settings-library-configuration: orchestrates LibraryConfigurationRepositoryPort; owns no SQL (Rule 7).
// FLOW: Query/Command Controllers -> SuperadminSettingsLibraryConfigurationService -> LibraryConfigurationRepositoryPort -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-constants/superadmin-settings-library-configuration-constants.js';
import { SuperadminLibraryConfigurationDefaultsSchema } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-dto/superadmin-settings-library-configuration.dto.js';
import {
  SuperadminSettingsLibraryConfigurationNotFoundException,
  SuperadminSettingsLibraryConfigurationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';
import type {
  LibraryConfigurationActorContext,
  LibraryConfigurationAuditMeta,
  LibraryConfigurationRepositoryPort,
  NotificationConnectionTestResponse,
  SuperadminLibraryConfigurationDefaults,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

export type {
  LibraryConfigurationActorContext,
  LibraryConfigurationRepositoryPort,
  NotificationConnectionTestResponse,
  SuperadminLibraryConfigurationDefaults,
};
export { SuperadminLibraryConfigurationDefaultsSchema };

const { PERMISSIONS } = SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS;

@Injectable()
export class SuperadminSettingsLibraryConfigurationService {
  constructor(private readonly repo: LibraryConfigurationRepositoryPort) {}

  private toAuditMeta(actor: LibraryConfigurationActorContext): LibraryConfigurationAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    };
  }

  /**
   * @description Retrieves persisted library configuration defaults from PostgreSQL (strict read; never auto-writes on GET).
   */
  async getDefaults(
    actor: LibraryConfigurationActorContext,
  ): Promise<SuperadminLibraryConfigurationDefaults> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const defaults = await this.repo.getDefaultsAsync();
    if (!defaults) {
      throw new SuperadminSettingsLibraryConfigurationNotFoundException(
        'SETTINGS.LIBRARY_CONFIG.NOT_FOUND',
        'No library configuration defaults have been configured yet.',
        'errors.not_found',
      );
    }
    return defaults;
  }

  /**
   * @description Validates and atomically persists library configuration defaults in PostgreSQL.
   */
  async updateDefaults(
    actor: LibraryConfigurationActorContext,
    rawInput: unknown,
  ): Promise<SuperadminLibraryConfigurationDefaults> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const parsed = SuperadminLibraryConfigurationDefaultsSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSettingsLibraryConfigurationValidationException(
        'SETTINGS.LIBRARY_CONFIG.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid library configuration defaults payload.',
        'errors.validation_failed',
      );
    }
    const nextDefaults: SuperadminLibraryConfigurationDefaults = {
      ...parsed.data,
      logoUrl: parsed.data.logoUrl ?? null,
      logoFileName: parsed.data.logoFileName ?? null,
      upiQrUrl: parsed.data.upiQrUrl ?? null,
      upiQrFileName: parsed.data.upiQrFileName ?? null,
      notificationsEnabled: parsed.data.notificationsEnabled ?? true,
      notificationChannel: parsed.data.notificationChannel ?? 'EMAIL',
      notificationSenderId: parsed.data.notificationSenderId ?? null,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveDefaultsAsync(nextDefaults, this.toAuditMeta(actor));
  }

  /**
   * @description Verifies notification channel configuration readiness from authoritative PostgreSQL state.
   */
  async testNotificationConnection(
    actor: LibraryConfigurationActorContext,
  ): Promise<NotificationConnectionTestResponse> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const readiness = await this.repo.checkNotificationReadinessAsync();
    return {
      success: true,
      message: readiness.connected
        ? `Notification channel (${readiness.channel}) configuration verified`
        : 'Notifications are disabled or not configured yet',
      data: {
        connected: readiness.connected,
        activeProvidersCount: readiness.activeProvidersCount,
        channel: readiness.channel,
        checkedAt: new Date().toISOString(),
      },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
