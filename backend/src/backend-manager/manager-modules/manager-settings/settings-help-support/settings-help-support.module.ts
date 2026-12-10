// RESPONSIBILITY: Autonomous sub-module NestJS registration for settings-help-support (Rule 0A.2).
// FLOW: manager domain aggregator module -> SettingsHelpSupportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerSettingsHelpSupportQueryController } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-controllers/manager-settings-help-support-query.controller.js';
import { ManagerSettingsHelpSupportCommandController } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-controllers/manager-settings-help-support-command.controller.js';
import { ManagerSettingsHelpSupportRepository } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

@Module({
  controllers: [ManagerSettingsHelpSupportQueryController, ManagerSettingsHelpSupportCommandController],
  providers: [ManagerSettingsHelpSupportRepository, ManagerSettingsHelpSupportService],
  exports: [ManagerSettingsHelpSupportService],
})
export class SettingsHelpSupportModule {}
