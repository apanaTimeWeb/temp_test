import { Module } from '@nestjs/common';
import { SuperadminSettingsLibraryConfigurationQueryController, SuperadminSettingsLibraryConfigurationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-controllers/superadmin-settings-library-configuration.controller.js';
import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

@Module({
  controllers: [SuperadminSettingsLibraryConfigurationQueryController, SuperadminSettingsLibraryConfigurationCommandController],
  providers: [SuperadminSettingsLibraryConfigurationService],
  exports: [SuperadminSettingsLibraryConfigurationService],
})
export class SettingsLibraryConfigurationModule {}
