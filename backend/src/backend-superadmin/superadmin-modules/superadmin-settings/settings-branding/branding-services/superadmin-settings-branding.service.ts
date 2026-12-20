// RESPONSIBILITY: Application service for settings-branding: orchestrates BrandingRepositoryPort; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsBrandingCommandController | SuperadminSettingsBrandingQueryController -> SuperadminSettingsBrandingService -> BrandingRepositoryPort -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SETTINGS_BRANDING_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-constants/superadmin-settings-branding-constants.js';
import { SuperadminSettingsBrandingSchema } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-dto/superadmin-settings-branding.dto.js';
import {
  SuperadminSettingsBrandingNotFoundException,
  SuperadminSettingsBrandingValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';
import type {
  BrandingActorContext,
  BrandingAuditMeta,
  BrandingRepositoryPort,
  SuperadminSettingsBrandingState,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-types/superadmin-settings-branding-types.js';

export type {
  BrandingActorContext,
  BrandingRepositoryPort,
  SuperadminSettingsBrandingState,
};
export { SuperadminSettingsBrandingSchema };

const { PERMISSIONS } = SUPERADMIN_SETTINGS_BRANDING_CONSTANTS;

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
   * @description Retrieves the persisted branding settings from PostgreSQL (strict read; never auto-writes on GET).
   */
  async getBranding(actor: BrandingActorContext): Promise<SuperadminSettingsBrandingState> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SETTINGS.BRANDING.FORBIDDEN');
    const state = await this.repo.getBrandingAsync();
    if (!state) {
      throw new SuperadminSettingsBrandingNotFoundException(
        'SETTINGS.BRANDING.NOT_FOUND',
        'No branding settings have been configured yet.',
        'errors.not_found',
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
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SETTINGS.BRANDING.FORBIDDEN');
    const parsed = SuperadminSettingsBrandingSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSettingsBrandingValidationException(
        'SETTINGS.BRANDING.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid branding settings payload.',
        'errors.validation_failed',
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
