// RESPONSIBILITY: Autonomous sub-module NestJS registration for settings-security (Rule 0A.2).
// FLOW: manager domain aggregator module -> SettingsSecurityModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerSettingsSecurityQueryController } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-controllers/manager-settings-security-query.controller.js';
import { ManagerSettingsSecurityCommandController } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-controllers/manager-settings-security-command.controller.js';
import { ManagerSettingsSecurityRepository } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security.repository.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';

@Module({
  controllers: [ManagerSettingsSecurityQueryController, ManagerSettingsSecurityCommandController],
  providers: [ManagerSettingsSecurityRepository, ManagerSettingsSecurityService],
  exports: [ManagerSettingsSecurityService],
})
export class SettingsSecurityModule {}
