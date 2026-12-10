// RESPONSIBILITY: NestJS module wiring for superadmin-settings.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminSettingsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SettingsBrandingModule } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/settings-branding.module.js';
import { SettingsGeneralModule } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/settings-general.module.js';
import { SettingsLibraryConfigurationModule } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/settings-library-configuration.module.js';

@Module({
  imports: [
    SettingsBrandingModule,
    SettingsGeneralModule,
    SettingsLibraryConfigurationModule,
  ],
  exports: [
    SettingsBrandingModule,
    SettingsGeneralModule,
    SettingsLibraryConfigurationModule,
  ],
})
export class SuperadminSettingsModule {}
