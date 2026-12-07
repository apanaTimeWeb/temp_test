// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-security.
import { Module } from '@nestjs/common';
import { AdminSettingsSecurityCommandController } from './security-controllers/admin-settings-security-command.controller.ts';
import { AdminSettingsSecurityQueryController } from './security-controllers/admin-settings-security-query.controller.ts';
import { AdminSettingsSecurityMapper } from './security-mappers/admin-settings-security.mapper.ts';
import { AdminSettingsSecurityReadRepository } from './security-repositories/admin-settings-security-read.repository.ts';
import { AdminSettingsSecurityWriteRepository } from './security-repositories/admin-settings-security-write.repository.ts';
import { AdminSettingsSecurityService } from './security-services/admin-settings-security.service.ts';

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
