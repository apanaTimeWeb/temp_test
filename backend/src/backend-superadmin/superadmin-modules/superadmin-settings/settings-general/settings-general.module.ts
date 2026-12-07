import { Module } from '@nestjs/common';
import { SuperadminSettingsGeneralController } from './general-controllers/superadmin-settings-general.controller.ts';
import { SuperadminSettingsGeneralService } from './general-services/superadmin-settings-general.service.ts';

@Module({
  controllers: [SuperadminSettingsGeneralController],
  providers: [SuperadminSettingsGeneralService],
  exports: [SuperadminSettingsGeneralService],
})
export class SettingsGeneralModule {}
