// RESPONSIBILITY: Application service for settings-general (settings general): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsGeneralCommandController | SuperadminSettingsGeneralQueryController -> SuperadminSettingsGeneralService -> domain rules only

import { BadRequestException, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

export const SuperadminSettingsGeneralConfigSchema = z
  .object({
    platformName: z.string().trim().min(1).max(80),
    platformLogoUrl: z.string().trim().max(500).default(''),
    faviconUrl: z.string().trim().max(500).default(''),
    supportEmail: z.string().trim().email().max(254),
    supportPhone: z.string().trim().max(30).default('+91 98765 43210'),
    currency: z.enum(['INR (₹)', 'USD ($)', 'AED (د.إ)', 'EUR (€)', 'GBP (£)']),
    timezone: z.enum(['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London', 'Asia/Dubai']),
    defaultLanguage: z.enum(['en', 'hi', 'fr', 'es', 'de', 'ar', 'nl']).default('en'),
  })
  .strict();

export type SuperadminSettingsGeneralState = z.infer<typeof SuperadminSettingsGeneralConfigSchema> & {
  readonly updatedAt: string;
};

/**
 * superadmin-settings-general.service implementation.
 */
@Injectable()
export class SuperadminSettingsGeneralService {
  private state: SuperadminSettingsGeneralState = {
    platformName: 'LibraryOS SaaS',
    platformLogoUrl: '',
    faviconUrl: '',
    supportEmail: 'support@libraryos.in',
    supportPhone: '+91 98765 43210',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata',
    defaultLanguage: 'en',
    updatedAt: '2026-06-01T00:00:00.000Z',
  };

  /**
   * @description Executes getGeneral operation.
   * @returns Operation result.
   */
  getGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.general.view', 'SETTINGS.GENERAL.FORBIDDEN');
    return this.state;
  }

  /**
   * @description Executes updateGeneral operation.
   * @returns Operation result.
   */
  updateGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.settings.general.update', 'SETTINGS.GENERAL.FORBIDDEN');
    const parsed = SuperadminSettingsGeneralConfigSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.state = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.state;
  }

  /**
   * @description Executes resetGeneral operation.
   * @returns Operation result.
   */
  resetGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.general.update', 'SETTINGS.GENERAL.FORBIDDEN');
    this.state = {
      platformName: 'LibraryOS SaaS',
      platformLogoUrl: '',
      faviconUrl: '',
      supportEmail: 'support@libraryos.in',
      supportPhone: '+91 98765 43210',
      currency: 'INR (₹)',
      timezone: 'Asia/Kolkata',
      defaultLanguage: 'en',
      updatedAt: new Date().toISOString(),
    };
    return this.state;
  }
}
