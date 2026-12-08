// RESPONSIBILITY: Autonomous sub-module NestJS registration for settings-branch-info (Rule 0A.2).
// FLOW: SettingsBranchInfoModule -> ManagerSettingsModule
import { Module } from '@nestjs/common';
import {
  ManagerSettingsBranchInfoCommandController,
  ManagerSettingsBranchInfoQueryController,
} from './branch-info-controllers/manager-settings-branch-info.controller.ts';
import { ManagerSettingsBranchInfoRepository } from './branch-info-repositories/manager-settings-branch-info.repository.ts';
import { ManagerSettingsBranchInfoService } from './branch-info-services/manager-settings-branch-info.service.ts';

@Module({
  controllers: [ManagerSettingsBranchInfoQueryController, ManagerSettingsBranchInfoCommandController],
  providers: [ManagerSettingsBranchInfoRepository, ManagerSettingsBranchInfoService],
  exports: [ManagerSettingsBranchInfoService],
})
export class SettingsBranchInfoModule {}
