// RESPONSIBILITY: NestJS module wiring for settings-library-configuration: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SettingsLibraryConfigurationModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSettingsLibraryConfigurationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-controllers/superadmin-settings-library-configuration-query.controller.js';
import { SuperadminSettingsLibraryConfigurationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-controllers/superadmin-settings-library-configuration-command.controller.js';
import { SuperadminSettingsLibraryConfigurationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.js';
import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

@Module({
  controllers: [SuperadminSettingsLibraryConfigurationQueryController, SuperadminSettingsLibraryConfigurationCommandController],
  providers: [SuperadminSettingsLibraryConfigurationReadRepository, SuperadminSettingsLibraryConfigurationService],
  exports: [SuperadminSettingsLibraryConfigurationReadRepository, SuperadminSettingsLibraryConfigurationService],
})
export class SettingsLibraryConfigurationModule {}
