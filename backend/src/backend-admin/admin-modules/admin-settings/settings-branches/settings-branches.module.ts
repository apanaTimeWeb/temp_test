// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-branches.
// FLOW: admin domain aggregator module -> SettingsBranchesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminSettingsBranchesCommandController } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-controllers/admin-settings-branches-command.controller.js';
import { AdminSettingsBranchesQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-controllers/admin-settings-branches-query.controller.js';
import { AdminSettingsBranchesMapper } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';
import { AdminSettingsBranchesReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-read.repository.js';
import { AdminSettingsBranchesWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-write.repository.js';
import { AdminSettingsBranchesService } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-services/admin-settings-branches.service.js';

@Module({
  controllers: [AdminSettingsBranchesQueryController, AdminSettingsBranchesCommandController],
  providers: [
    AdminSettingsBranchesMapper,
    AdminSettingsBranchesReadRepository,
    AdminSettingsBranchesWriteRepository,
    AdminSettingsBranchesService,
  ],
  exports: [AdminSettingsBranchesService],
})
export class SettingsBranchesModule {}
