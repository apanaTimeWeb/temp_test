// RESPONSIBILITY: Application service for settings-library-configuration: orchestrates LibraryConfigurationRepositoryPort; owns no SQL (Rule 7).
// FLOW: Query/Command Controllers -> SuperadminSettingsLibraryConfigurationService -> LibraryConfigurationRepositoryPort -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSettingsLibraryConfigurationNotFoundException,
  SuperadminSettingsLibraryConfigurationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-exceptions/superadmin-settings-library-configuration-exceptions.js';
import type {
  LibraryConfigurationAuditMeta,
  SuperadminLibraryConfigurationDefaultsRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.js';

export type SuperadminLibraryConfigurationDefaults = SuperadminLibraryConfigurationDefaultsRecord;

export interface LibraryConfigurationActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface LibraryConfigurationRepositoryPort {
  hasLiveDatabase(): boolean;
  getDefaultsAsync(): Promise<SuperadminLibraryConfigurationDefaultsRecord | null>;
  saveDefaultsAsync(
    defaults: SuperadminLibraryConfigurationDefaultsRecord,
    auditMeta?: LibraryConfigurationAuditMeta,
  ): Promise<SuperadminLibraryConfigurationDefaultsRecord>;
  checkNotificationReadinessAsync(): Promise<{
    readonly connected: boolean;
    readonly activeProvidersCount: number;
    readonly channel: string;
  }>;
}

const safeImageDataUrlSchema = z
  .string()
  .trim()
  .max(400_000, 'Image payload exceeds maximum allowed size.')
  .refine(
    (value) =>
      value.startsWith('https://') ||
      /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(value),
    {
      message: 'Image URL must be a valid HTTPS URL or base64 PNG/JPG/WEBP/SVG image data URL.',
    },
  );

export const SuperadminLibraryConfigurationDefaultsSchema = z
  .object({
    appName: z.string().trim().min(2).max(80),
    primaryColor: z.string().trim().min(1),
    secondaryColor: z.string().trim().min(1),
    logoUrl: safeImageDataUrlSchema.nullable().optional(),
    logoFileName: z.string().trim().max(160).nullable().optional(),
    gracePeriod: z.coerce.number().int().min(0).max(365),
    penaltyPerDay: z.coerce.number().min(0).max(1000000),
    enableLateFees: z.boolean(),
    daysBefore: z.coerce.number().int().min(0).max(365),
    enableAutoSuspend: z.boolean(),
    enableAutoRestore: z.boolean(),
    upiId: z.string().trim().max(128),
    upiQrUrl: safeImageDataUrlSchema.nullable().optional(),
    upiQrFileName: z.string().trim().max(160).nullable().optional(),
    acceptCash: z.boolean(),
    acceptUpi: z.boolean(),
    acceptCard: z.boolean(),
    acceptBank: z.boolean(),
    notificationsEnabled: z.boolean().optional(),
    notificationChannel: z.enum(['EMAIL', 'SMS', 'WHATSAPP']).optional(),
    notificationSenderId: z.string().trim().max(120).nullable().optional(),
    libraryName: z.string().trim().min(2).max(120),
    libraryTimezone: z.string().trim().min(1).max(80),
    libraryCurrency: z.string().trim().min(1).max(40),
  })
  .strict();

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
   * @description Retrieves persisted library configuration defaults from PostgreSQL.
   */
  async getDefaults(
    actor: LibraryConfigurationActorContext,
  ): Promise<SuperadminLibraryConfigurationDefaults> {
    assertSuperadminActor(actor, 'superadmin.settings.library_config.view', 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const defaults = await this.repo.getDefaultsAsync();
    if (!defaults) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.saveDefaultsAsync(
          {
            appName: 'Library OS',
            primaryColor: '#4f46e5',
            secondaryColor: '#0ea5e9',
            logoUrl: null,
            logoFileName: null,
            gracePeriod: 3,
            penaltyPerDay: 20,
            enableLateFees: true,
            daysBefore: 7,
            enableAutoSuspend: true,
            enableAutoRestore: true,
            upiId: 'libraryos@upi',
            upiQrUrl: null,
            upiQrFileName: null,
            acceptCash: true,
            acceptUpi: true,
            acceptCard: true,
            acceptBank: true,
            notificationsEnabled: true,
            notificationChannel: 'EMAIL',
            notificationSenderId: 'LibraryOS Alerts',
            libraryName: 'Library OS',
            libraryTimezone: 'Asia/Kolkata',
            libraryCurrency: 'INR (₹)',
            updatedAt: new Date().toISOString(),
          },
          this.toAuditMeta(actor),
        );
      }
      throw new SuperadminSettingsLibraryConfigurationNotFoundException(
        'SETTINGS.LIBRARY_CONFIG.NOT_FOUND',
        'No library configuration defaults have been configured yet.',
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
    assertSuperadminActor(actor, 'superadmin.settings.library_config.update', 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const parsed = SuperadminLibraryConfigurationDefaultsSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSettingsLibraryConfigurationValidationException(
        'SETTINGS.LIBRARY_CONFIG.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? parsed.error.message,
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
  async testNotificationConnection(actor: LibraryConfigurationActorContext) {
    assertSuperadminActor(actor, 'superadmin.settings.library_config.update', 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    const readiness = await this.repo.checkNotificationReadinessAsync();
    return {
      success: true as const,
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
