// RESPONSIBILITY: Application service for settings-branding (settings branding): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsBrandingCommandController | SuperadminSettingsBrandingQueryController -> SuperadminSettingsBrandingService -> domain rules only

import { BadRequestException, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

const sixDigitHex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/);

export const SuperadminSettingsBrandingSchema = z
  .object({
    libraryName: z.string().trim().min(2).max(80),
    tagline: z.string().trim().max(120),
    primaryColor: sixDigitHex,
    accentColor: sixDigitHex,
  })
  .strict();

export type SuperadminSettingsBrandingState = z.infer<typeof SuperadminSettingsBrandingSchema> & {
  readonly updatedAt: string;
};

/**
 * superadmin-settings-branding.service implementation.
 */
@Injectable()
export class SuperadminSettingsBrandingService {
  private state: SuperadminSettingsBrandingState = {
    libraryName: 'LibraryOS Platform',
    tagline: 'Enterprise Library Management System',
    primaryColor: '#2563EB',
    accentColor: '#FACC15',
    updatedAt: '2026-06-01T00:00:00.000Z',
  };

  /**
   * @description Executes getBranding operation.
   * @returns Operation result.
   */
  getBranding(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.branding.view', 'SETTINGS.BRANDING.FORBIDDEN');
    return this.state;
  }

  /**
   * @description Executes updateBranding operation.
   * @returns Operation result.
   */
  updateBranding(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.settings.branding.update', 'SETTINGS.BRANDING.FORBIDDEN');
    const parsed = SuperadminSettingsBrandingSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.state = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.state;
  }
}
