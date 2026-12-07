import { Module } from '@nestjs/common';
import { SuperadminSettingsBrandingController } from './branding-controllers/superadmin-settings-branding.controller.ts';
import { SuperadminSettingsBrandingService } from './branding-services/superadmin-settings-branding.service.ts';

@Module({
  controllers: [SuperadminSettingsBrandingController],
  providers: [SuperadminSettingsBrandingService],
  exports: [SuperadminSettingsBrandingService],
})
export class SettingsBrandingModule {}
