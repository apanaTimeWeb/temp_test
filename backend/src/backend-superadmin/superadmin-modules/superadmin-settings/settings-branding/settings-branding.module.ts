// RESPONSIBILITY: NestJS module wiring for settings-branding: registers SuperadminCoreModule, controllers, repository, and service.
// FLOW: superadmin domain aggregator module -> SettingsBrandingModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSettingsBrandingCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-controllers/superadmin-settings-branding-command.controller.js';
import { SuperadminSettingsBrandingQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-controllers/superadmin-settings-branding-query.controller.js';
import { SuperadminSettingsBrandingReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-read.repository.js';
import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSettingsBrandingQueryController, SuperadminSettingsBrandingCommandController],
  providers: [
    SuperadminSettingsBrandingReadRepository,
    {
      provide: SuperadminSettingsBrandingService,
      useFactory: (repository: SuperadminSettingsBrandingReadRepository) =>
        new SuperadminSettingsBrandingService(repository),
      inject: [SuperadminSettingsBrandingReadRepository],
    },
  ],
  exports: [SuperadminSettingsBrandingReadRepository, SuperadminSettingsBrandingService],
})
export class SettingsBrandingModule {}
