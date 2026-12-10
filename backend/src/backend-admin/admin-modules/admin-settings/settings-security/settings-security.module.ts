// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-security.
// FLOW: admin domain aggregator module -> SettingsSecurityModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminSettingsSecurityCommandController } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-controllers/admin-settings-security-command.controller.js';
import { AdminSettingsSecurityQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-controllers/admin-settings-security-query.controller.js';
import { AdminSettingsSecurityMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';
import { AdminSettingsSecurityReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-read.repository.js';
import { AdminSettingsSecurityWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-write.repository.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';

@Module({
  controllers: [AdminSettingsSecurityQueryController, AdminSettingsSecurityCommandController],
  providers: [
    AdminSettingsSecurityMapper,
    AdminSettingsSecurityReadRepository,
    AdminSettingsSecurityWriteRepository,
    AdminSettingsSecurityService,
  ],
  exports: [AdminSettingsSecurityService],
})
export class SettingsSecurityModule { }
