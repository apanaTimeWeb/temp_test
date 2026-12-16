// RESPONSIBILITY: NestJS module wiring for settings-library-configuration: registers SuperadminCoreModule, controllers, repository, and service.
// FLOW: superadmin domain aggregator module -> SettingsLibraryConfigurationModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSettingsLibraryConfigurationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-controllers/superadmin-settings-library-configuration-command.controller.js';
import { SuperadminSettingsLibraryConfigurationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-controllers/superadmin-settings-library-configuration-query.controller.js';
import { SuperadminSettingsLibraryConfigurationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.js';
import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminSettingsLibraryConfigurationQueryController,
    SuperadminSettingsLibraryConfigurationCommandController,
  ],
  providers: [
    SuperadminSettingsLibraryConfigurationReadRepository,
    {
      provide: SuperadminSettingsLibraryConfigurationService,
      useFactory: (repository: SuperadminSettingsLibraryConfigurationReadRepository) =>
        new SuperadminSettingsLibraryConfigurationService(repository),
      inject: [SuperadminSettingsLibraryConfigurationReadRepository],
    },
  ],
  exports: [
    SuperadminSettingsLibraryConfigurationReadRepository,
    SuperadminSettingsLibraryConfigurationService,
  ],
})
export class SettingsLibraryConfigurationModule {}
