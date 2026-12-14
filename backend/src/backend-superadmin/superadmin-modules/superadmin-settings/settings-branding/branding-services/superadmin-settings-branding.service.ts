// RESPONSIBILITY: Application service for settings-branding: orchestrates SuperadminSettingsBrandingReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsBrandingCommandController | SuperadminSettingsBrandingQueryController -> SuperadminSettingsBrandingService -> SuperadminSettingsBrandingReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSettingsBrandingNotFoundException,
  SuperadminSettingsBrandingValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';
import {
  SuperadminSettingsBrandingReadRepository,
  type SuperadminSettingsBrandingRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-read.repository.js';

const sixDigitHex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/);

export const SuperadminSettingsBrandingSchema = z
  .object({
    libraryName: z.string().trim().min(2).max(80),
    tagline: z.string().trim().max(120),
    primaryColor: sixDigitHex,
    accentColor: sixDigitHex,
  })
  .strict();

export type SuperadminSettingsBrandingState = SuperadminSettingsBrandingRecord;

/**
 * superadmin-settings-branding.service implementation.
 */
@Injectable()
export class SuperadminSettingsBrandingService {
  private readonly repo: SuperadminSettingsBrandingReadRepository;

  constructor(@Optional() repository?: SuperadminSettingsBrandingReadRepository) {
    this.repo = repository ?? new SuperadminSettingsBrandingReadRepository();
  }

  /**
   * @description Seeds branding settings strictly for offline unit test harnesses.
   */
  seed(state: SuperadminSettingsBrandingState | null): void {
    this.repo.seed(state);
  }

  /**
   * @description Retrieves the persisted branding settings.
   */
  async getBranding(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.branding.view', 'SETTINGS.BRANDING.FORBIDDEN');
    const state = await this.repo.getBrandingAsync();
    if (!state) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.saveBrandingAsync({
          libraryName: 'Library OS',
          tagline: 'Multi-Branch Study Library Management System',
          primaryColor: '#4f46e5',
          accentColor: '#0ea5e9',
          updatedAt: new Date().toISOString(),
        });
      }
      throw new SuperadminSettingsBrandingNotFoundException(
        'SETTINGS.BRANDING.NOT_FOUND',
        'No branding settings have been configured yet.',
      );
    }
    return state;
  }

  /**
   * @description Validates and persists the branding settings.
   */
  async updateBranding(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.settings.branding.update', 'SETTINGS.BRANDING.FORBIDDEN');
    const parsed = SuperadminSettingsBrandingSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSettingsBrandingValidationException(
        'SETTINGS.BRANDING.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const nextState: SuperadminSettingsBrandingState = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveBrandingAsync(nextState);
  }
}
