import { Module } from '@nestjs/common';
import { SuperadminSettingsLibraryConfigurationController } from './library-configuration-controllers/superadmin-settings-library-configuration.controller.ts';
import { SuperadminSettingsLibraryConfigurationService } from './library-configuration-services/superadmin-settings-library-configuration.service.ts';

@Module({
  controllers: [SuperadminSettingsLibraryConfigurationController],
  providers: [SuperadminSettingsLibraryConfigurationService],
  exports: [SuperadminSettingsLibraryConfigurationService],
})
export class SettingsLibraryConfigurationModule {}
