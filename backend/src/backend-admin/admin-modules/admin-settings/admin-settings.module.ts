// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-settings (Rule 2).
// FLOW: admin domain aggregator module -> AdminSettingsDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SettingsBranchesModule } from '@/backend-admin/admin-modules/admin-settings/settings-branches/settings-branches.module.js';
import { SettingsProfileModule } from '@/backend-admin/admin-modules/admin-settings/settings-profile/settings-profile.module.js';
import { SettingsSecurityModule } from '@/backend-admin/admin-modules/admin-settings/settings-security/settings-security.module.js';
import { SettingsSupportModule } from '@/backend-admin/admin-modules/admin-settings/settings-support/settings-support.module.js';

@Module({
  imports: [SettingsProfileModule, SettingsBranchesModule, SettingsSecurityModule, SettingsSupportModule],
  exports: [SettingsProfileModule, SettingsBranchesModule, SettingsSecurityModule, SettingsSupportModule],
})
export class AdminSettingsDomainModule {}
