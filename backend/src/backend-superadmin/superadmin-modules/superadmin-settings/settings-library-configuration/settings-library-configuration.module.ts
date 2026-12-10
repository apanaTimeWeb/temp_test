// RESPONSIBILITY: NestJS module wiring for settings-library-configuration: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SettingsLibraryConfigurationModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSettingsLibraryConfigurationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-controllers/superadmin-settings-library-configuration-query.controller.js';
import { SuperadminSettingsLibraryConfigurationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-controllers/superadmin-settings-library-configuration-command.controller.js';
import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

@Module({
  controllers: [SuperadminSettingsLibraryConfigurationQueryController, SuperadminSettingsLibraryConfigurationCommandController],
  providers: [SuperadminSettingsLibraryConfigurationService],
  exports: [SuperadminSettingsLibraryConfigurationService],
})
export class SettingsLibraryConfigurationModule {}
