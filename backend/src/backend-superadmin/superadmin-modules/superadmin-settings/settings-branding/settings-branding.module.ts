import { Module } from '@nestjs/common';
import { SuperadminSettingsBrandingController } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-controllers/superadmin-settings-branding.controller.js';
import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

@Module({
  controllers: [SuperadminSettingsBrandingController],
  providers: [SuperadminSettingsBrandingService],
  exports: [SuperadminSettingsBrandingService],
})
export class SettingsBrandingModule {}
