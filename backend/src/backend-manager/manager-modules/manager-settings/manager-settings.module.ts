// RESPONSIBILITY: Pure aggregator NestJS module for manager-settings (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerSettingsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SettingsBranchInfoModule } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/settings-branch-info.module.js';
import { SettingsHelpSupportModule } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/settings-help-support.module.js';
import { SettingsSecurityModule } from '@/backend-manager/manager-modules/manager-settings/settings-security/settings-security.module.js';

@Module({
  imports: [SettingsBranchInfoModule, SettingsHelpSupportModule, SettingsSecurityModule],
  exports: [SettingsBranchInfoModule, SettingsHelpSupportModule, SettingsSecurityModule],
})
export class ManagerSettingsModule {}
