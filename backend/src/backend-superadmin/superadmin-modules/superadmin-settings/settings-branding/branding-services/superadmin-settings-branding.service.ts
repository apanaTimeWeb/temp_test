// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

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

  getBranding(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.settings.branding.view')) {
      throw new ForbiddenException('SETTINGS.BRANDING.FORBIDDEN');
    }
    return this.state;
  }

  updateBranding(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.settings.branding.update')) {
      throw new ForbiddenException('SETTINGS.BRANDING.FORBIDDEN');
    }
    const parsed = SuperadminSettingsBrandingSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.state = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.state;
  }
}
