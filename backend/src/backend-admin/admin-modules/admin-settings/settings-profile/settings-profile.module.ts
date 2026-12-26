// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-profile.
// FLOW: admin domain aggregator module -> SettingsProfileModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminSettingsProfileCommandController } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-controllers/admin-settings-profile-command.controller.js';
import { AdminSettingsProfileQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-controllers/admin-settings-profile-query.controller.js';
import { AdminSettingsProfileMapper } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';
import { AdminSettingsProfileMasterReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-master-read.repository.js';
import { AdminSettingsProfileReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.js';
import { AdminSettingsProfileSubscriptionRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-subscription.repository.js';
import { AdminSettingsProfileWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';

@Module({
  controllers: [AdminSettingsProfileQueryController, AdminSettingsProfileCommandController],
  providers: [
    AdminSettingsProfileMapper,
    AdminSettingsProfileMasterReadRepository,
    AdminSettingsProfileReadRepository,
    AdminSettingsProfileSubscriptionRepository,
    AdminSettingsProfileWriteRepository,
    AdminSettingsProfileService,
  ],
  exports: [AdminSettingsProfileService],
})
export class SettingsProfileModule {}
