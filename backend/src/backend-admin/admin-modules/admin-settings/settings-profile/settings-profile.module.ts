// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-profile.
// FLOW: AdminSettingsDomainModule -> SettingsProfileModule
import { Module } from '@nestjs/common';
import { AdminSettingsProfileCommandController } from './profile-controllers/admin-settings-profile-command.controller.ts';
import { AdminSettingsProfileQueryController } from './profile-controllers/admin-settings-profile-query.controller.ts';
import { AdminSettingsProfileMapper } from './profile-mappers/admin-settings-profile.mapper.ts';
import { AdminSettingsProfileReadRepository } from './profile-repositories/admin-settings-profile-read.repository.ts';
import { AdminSettingsProfileWriteRepository } from './profile-repositories/admin-settings-profile-write.repository.ts';
import { AdminSettingsProfileService } from './profile-services/admin-settings-profile.service.ts';

@Module({
  controllers: [AdminSettingsProfileQueryController, AdminSettingsProfileCommandController],
  providers: [
    AdminSettingsProfileMapper,
    AdminSettingsProfileReadRepository,
    AdminSettingsProfileWriteRepository,
    AdminSettingsProfileService,
  ],
  exports: [AdminSettingsProfileService],
})
export class SettingsProfileModule {}
