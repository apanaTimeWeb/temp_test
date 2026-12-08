// RESPONSIBILITY: Autonomous sub-module NestJS registration for settings-security (Rule 0A.2).
// FLOW: SettingsSecurityModule -> ManagerSettingsModule
import { Module } from '@nestjs/common';
import {
  ManagerSettingsSecurityCommandController,
  ManagerSettingsSecurityQueryController,
} from './security-controllers/manager-settings-security.controller.ts';
import { ManagerSettingsSecurityRepository } from './security-repositories/manager-settings-security.repository.ts';
import { ManagerSettingsSecurityService } from './security-services/manager-settings-security.service.ts';

@Module({
  controllers: [ManagerSettingsSecurityQueryController, ManagerSettingsSecurityCommandController],
  providers: [ManagerSettingsSecurityRepository, ManagerSettingsSecurityService],
  exports: [ManagerSettingsSecurityService],
})
export class SettingsSecurityModule {}
