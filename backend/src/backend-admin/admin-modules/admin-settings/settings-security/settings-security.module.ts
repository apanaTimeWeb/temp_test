// RESPONSIBILITY: Autonomous NestJS sub-module definition for settings-security.
// FLOW: admin domain aggregator module -> SettingsSecurityModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminSettingsSecurityCommandController } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-controllers/admin-settings-security-command.controller.js';
import { AdminSettingsSecurityMfaController } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-controllers/admin-settings-security-mfa.controller.js';
import { AdminSettingsSecurityQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-controllers/admin-settings-security-query.controller.js';
import { AdminSettingsSecurityEventMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-event.mapper.js';
import { AdminSettingsSecurityMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';
import { AdminSettingsSecurityMfaRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-mfa.repository.js';
import { AdminSettingsSecurityReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-read.repository.js';
import { AdminSettingsSecuritySessionReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-session-read.repository.js';
import { AdminSettingsSecuritySessionWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-session-write.repository.js';
import { AdminSettingsSecurityWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-write.repository.js';
import { AdminSettingsSecurityMfaService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security-mfa.service.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';

@Module({
  controllers: [
    AdminSettingsSecurityQueryController,
    AdminSettingsSecurityCommandController,
    AdminSettingsSecurityMfaController,
  ],
  providers: [
    AdminSettingsSecurityMapper,
    AdminSettingsSecurityEventMapper,
    AdminSettingsSecurityReadRepository,
    AdminSettingsSecurityWriteRepository,
    AdminSettingsSecuritySessionReadRepository,
    AdminSettingsSecuritySessionWriteRepository,
    AdminSettingsSecurityMfaRepository,
    AdminSettingsSecurityService,
    AdminSettingsSecurityMfaService,
  ],
  exports: [AdminSettingsSecurityService, AdminSettingsSecurityMfaService],
})
export class SettingsSecurityModule {}
