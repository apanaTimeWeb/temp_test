// RESPONSIBILITY: Application service for settings-branding: orchestrates BrandingRepositoryPort; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsBrandingCommandController | SuperadminSettingsBrandingQueryController -> SuperadminSettingsBrandingService -> BrandingRepositoryPort -> PostgreSQL

import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSettingsBrandingNotFoundException,
  SuperadminSettingsBrandingValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';
import type {
  BrandingAuditMeta,
  SuperadminSettingsBrandingRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-read.repository.js';

export type SuperadminSettingsBrandingState = SuperadminSettingsBrandingRecord;

export interface BrandingActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface BrandingRepositoryPort {
  hasLiveDatabase(): boolean;
  getBrandingAsync(): Promise<SuperadminSettingsBrandingRecord | null>;
  saveBrandingAsync(
    state: SuperadminSettingsBrandingRecord,
    auditMeta?: BrandingAuditMeta,
  ): Promise<SuperadminSettingsBrandingRecord>;
}

const sixDigitHex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/);

const safeLogoUrlSchema = z
  .string()
  .trim()
  .max(400_000, 'Logo payload exceeds maximum allowed size.')
  .refine(
    (value) =>
      value.startsWith('https://') ||
      /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(value),
    {
      message: 'logoUrl must be a valid HTTPS URL or base64 PNG/JPG/WEBP/SVG image data URL.',
    },
  );

export const SuperadminSettingsBrandingSchema = z
  .object({
    libraryName: z.string().trim().min(2).max(80),
    tagline: z.string().trim().max(120),
    primaryColor: sixDigitHex,
    accentColor: sixDigitHex,
    logoUrl: safeLogoUrlSchema.nullable().optional(),
    logoFileName: z.string().trim().max(160).nullable().optional(),
  })
  .strict();

@Injectable()
export class SuperadminSettingsBrandingService {
  constructor(private readonly repo: BrandingRepositoryPort) {}

  private toAuditMeta(actor: BrandingActorContext): BrandingAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    };
  }

  /**
   * @description Retrieves the persisted branding settings from PostgreSQL.
   */
  async getBranding(actor: BrandingActorContext): Promise<SuperadminSettingsBrandingState> {
    assertSuperadminActor(actor, 'superadmin.settings.branding.view', 'SETTINGS.BRANDING.FORBIDDEN');
    const state = await this.repo.getBrandingAsync();
    if (!state) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.saveBrandingAsync(
          {
            libraryName: 'Library OS',
            tagline: 'Multi-Branch Study Library Management System',
            primaryColor: '#4f46e5',
            accentColor: '#0ea5e9',
            logoUrl: null,
            logoFileName: null,
            updatedAt: new Date().toISOString(),
          },
          this.toAuditMeta(actor),
        );
      }
      throw new SuperadminSettingsBrandingNotFoundException(
        'SETTINGS.BRANDING.NOT_FOUND',
        'No branding settings have been configured yet.',
      );
    }
    return state;
  }

  /**
   * @description Validates and persists the branding settings atomically in PostgreSQL.
   */
  async updateBranding(
    actor: BrandingActorContext,
    rawInput: unknown,
  ): Promise<SuperadminSettingsBrandingState> {
    assertSuperadminActor(actor, 'superadmin.settings.branding.update', 'SETTINGS.BRANDING.FORBIDDEN');
    const parsed = SuperadminSettingsBrandingSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSettingsBrandingValidationException(
        'SETTINGS.BRANDING.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? parsed.error.message,
      );
    }
    const nextState: SuperadminSettingsBrandingState = {
      libraryName: parsed.data.libraryName,
      tagline: parsed.data.tagline,
      primaryColor: parsed.data.primaryColor,
      accentColor: parsed.data.accentColor,
      logoUrl: parsed.data.logoUrl ?? null,
      logoFileName: parsed.data.logoFileName ?? null,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveBrandingAsync(nextState, this.toAuditMeta(actor));
  }
}
