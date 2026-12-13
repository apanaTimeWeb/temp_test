// RESPONSIBILITY: NestJS module wiring for settings-general: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SettingsGeneralModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSettingsGeneralQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-controllers/superadmin-settings-general-query.controller.js';
import { SuperadminSettingsGeneralCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-controllers/superadmin-settings-general-command.controller.js';
import { SuperadminSettingsGeneralReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-read.repository.js';
import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

@Module({
  controllers: [SuperadminSettingsGeneralQueryController, SuperadminSettingsGeneralCommandController],
  providers: [SuperadminSettingsGeneralReadRepository, SuperadminSettingsGeneralService],
  exports: [SuperadminSettingsGeneralReadRepository, SuperadminSettingsGeneralService],
})
export class SettingsGeneralModule {}
