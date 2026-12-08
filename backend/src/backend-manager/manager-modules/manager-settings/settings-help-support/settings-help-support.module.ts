// RESPONSIBILITY: Autonomous sub-module NestJS registration for settings-help-support (Rule 0A.2).
// FLOW: SettingsHelpSupportModule -> ManagerSettingsModule
import { Module } from '@nestjs/common';
import {
  ManagerSettingsHelpSupportCommandController,
  ManagerSettingsHelpSupportQueryController,
} from './help-support-controllers/manager-settings-help-support.controller.ts';
import { ManagerSettingsHelpSupportRepository } from './help-support-repositories/manager-settings-help-support.repository.ts';
import { ManagerSettingsHelpSupportService } from './help-support-services/manager-settings-help-support.service.ts';

@Module({
  controllers: [ManagerSettingsHelpSupportQueryController, ManagerSettingsHelpSupportCommandController],
  providers: [ManagerSettingsHelpSupportRepository, ManagerSettingsHelpSupportService],
  exports: [ManagerSettingsHelpSupportService],
})
export class SettingsHelpSupportModule {}
