// RESPONSIBILITY: NestJS module wiring for settings-general: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SettingsGeneralModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSettingsGeneralQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-controllers/superadmin-settings-general-query.controller.js';
import { SuperadminSettingsGeneralCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-controllers/superadmin-settings-general-command.controller.js';
import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

@Module({
  controllers: [SuperadminSettingsGeneralQueryController, SuperadminSettingsGeneralCommandController],
  providers: [SuperadminSettingsGeneralService],
  exports: [SuperadminSettingsGeneralService],
})
export class SettingsGeneralModule {}
