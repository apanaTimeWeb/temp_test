// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-branches.
import { Module } from '@nestjs/common';
import { AdminSettingsBranchesCommandController } from './branches-controllers/admin-settings-branches-command.controller.ts';
import { AdminSettingsBranchesQueryController } from './branches-controllers/admin-settings-branches-query.controller.ts';
import { AdminSettingsBranchesMapper } from './branches-mappers/admin-settings-branches.mapper.ts';
import { AdminSettingsBranchesReadRepository } from './branches-repositories/admin-settings-branches-read.repository.ts';
import { AdminSettingsBranchesWriteRepository } from './branches-repositories/admin-settings-branches-write.repository.ts';
import { AdminSettingsBranchesService } from './branches-services/admin-settings-branches.service.ts';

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
