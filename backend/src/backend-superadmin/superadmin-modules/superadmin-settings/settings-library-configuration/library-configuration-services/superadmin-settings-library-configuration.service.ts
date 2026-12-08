// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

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

export type SuperadminLibraryConfigurationDefaults = z.infer<
  typeof SuperadminLibraryConfigurationDefaultsSchema
> & { readonly updatedAt: string };

/**
 * superadmin-settings-library-configuration.service implementation.
 */
@Injectable()
export class SuperadminSettingsLibraryConfigurationService {
  private defaults: SuperadminLibraryConfigurationDefaults = {
    appName: 'LibraryOS',
    primaryColor: '#2563EB',
    secondaryColor: '#FACC15',
    gracePeriod: 7,
    penaltyPerDay: 50,
    enableLateFees: true,
    daysBefore: 14,
    enableAutoSuspend: true,
    enableAutoRestore: true,
    upiId: 'libraryos@upi',
    acceptCash: true,
    acceptUpi: true,
    acceptCard: true,
    acceptBank: true,
    libraryName: 'Default Library Template',
    libraryTimezone: 'Asia/Kolkata',
    libraryCurrency: 'INR',
    updatedAt: '2026-06-01T00:00:00.000Z',
  };

  getDefaults(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.settings.library_config.view')) {
      throw new ForbiddenException('SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    }
    return this.defaults;
  }

  updateDefaults(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.settings.library_config.update')) {
      throw new ForbiddenException('SETTINGS.LIBRARY_CONFIG.FORBIDDEN');
    }
    const parsed = SuperadminLibraryConfigurationDefaultsSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.defaults = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.defaults;
  }
}
