// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-settings (Rule 2).
import { Module } from '@nestjs/common';
import { SettingsBranchesModule } from './settings-branches/settings-branches.module.ts';
import { SettingsProfileModule } from './settings-profile/settings-profile.module.ts';
import { SettingsSecurityModule } from './settings-security/settings-security.module.ts';
import { SettingsSupportModule } from './settings-support/settings-support.module.ts';

@Module({
  imports: [SettingsProfileModule, SettingsBranchesModule, SettingsSecurityModule, SettingsSupportModule],
  exports: [SettingsProfileModule, SettingsBranchesModule, SettingsSecurityModule, SettingsSupportModule],
})
export class AdminSettingsDomainModule {}
