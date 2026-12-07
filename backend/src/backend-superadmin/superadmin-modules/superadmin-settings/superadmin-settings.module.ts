import { Module } from '@nestjs/common';
import { SettingsBrandingModule } from './settings-branding/settings-branding.module.ts';
import { SettingsGeneralModule } from './settings-general/settings-general.module.ts';
import { SettingsLibraryConfigurationModule } from './settings-library-configuration/settings-library-configuration.module.ts';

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
