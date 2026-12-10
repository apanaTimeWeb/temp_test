// RESPONSIBILITY: NestJS module wiring for settings-branding: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SettingsBrandingModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSettingsBrandingQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-controllers/superadmin-settings-branding-query.controller.js';
import { SuperadminSettingsBrandingCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-controllers/superadmin-settings-branding-command.controller.js';
import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

@Module({
  controllers: [SuperadminSettingsBrandingQueryController, SuperadminSettingsBrandingCommandController],
  providers: [SuperadminSettingsBrandingService],
  exports: [SuperadminSettingsBrandingService],
})
export class SettingsBrandingModule {}
