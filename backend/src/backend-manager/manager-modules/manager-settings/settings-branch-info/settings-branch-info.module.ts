// RESPONSIBILITY: Autonomous sub-module NestJS registration for settings-branch-info (Rule 0A.2).
// FLOW: manager domain aggregator module -> SettingsBranchInfoModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerSettingsBranchInfoQueryController } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-controllers/manager-settings-branch-info-query.controller.js';
import { ManagerSettingsBranchInfoCommandController } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-controllers/manager-settings-branch-info-command.controller.js';
import { ManagerSettingsBranchInfoRepository } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-repositories/manager-settings-branch-info.repository.js';
import { ManagerSettingsBranchInfoService } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info.service.js';

@Module({
  controllers: [ManagerSettingsBranchInfoQueryController, ManagerSettingsBranchInfoCommandController],
  providers: [ManagerSettingsBranchInfoRepository, ManagerSettingsBranchInfoService],
  exports: [ManagerSettingsBranchInfoService],
})
export class SettingsBranchInfoModule {}
