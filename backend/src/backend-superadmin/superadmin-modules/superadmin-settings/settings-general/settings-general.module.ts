// RESPONSIBILITY: NestJS module wiring for settings-general: registers SuperadminCoreModule, controllers, repository, and service.
// FLOW: superadmin domain aggregator module -> SettingsGeneralModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSettingsGeneralCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-controllers/superadmin-settings-general-command.controller.js';
import { SuperadminSettingsGeneralQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-controllers/superadmin-settings-general-query.controller.js';
import { SuperadminSettingsGeneralReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-read.repository.js';
import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSettingsGeneralQueryController, SuperadminSettingsGeneralCommandController],
  providers: [
    SuperadminSettingsGeneralReadRepository,
    {
      provide: SuperadminSettingsGeneralService,
      useFactory: (repository: SuperadminSettingsGeneralReadRepository) =>
        new SuperadminSettingsGeneralService(repository),
      inject: [SuperadminSettingsGeneralReadRepository],
    },
  ],
  exports: [SuperadminSettingsGeneralReadRepository, SuperadminSettingsGeneralService],
})
export class SettingsGeneralModule {}
