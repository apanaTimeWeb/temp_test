import { Module } from '@nestjs/common';
import { SuperadminSettingsGeneralController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-controllers/superadmin-settings-general.controller.js';
import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

@Module({
  controllers: [SuperadminSettingsGeneralController],
  providers: [SuperadminSettingsGeneralService],
  exports: [SuperadminSettingsGeneralService],
})
export class SettingsGeneralModule {}
