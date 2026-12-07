// RESPONSIBILITY: Pure aggregator NestJS module for manager-settings (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerSettingsModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { SettingsBranchInfoModule } from './settings-branch-info/settings-branch-info.module.ts';
import { SettingsHelpSupportModule } from './settings-help-support/settings-help-support.module.ts';
import { SettingsSecurityModule } from './settings-security/settings-security.module.ts';

@Module({
  imports: [SettingsBranchInfoModule, SettingsHelpSupportModule, SettingsSecurityModule],
  exports: [SettingsBranchInfoModule, SettingsHelpSupportModule, SettingsSecurityModule],
})
export class ManagerSettingsModule {}
