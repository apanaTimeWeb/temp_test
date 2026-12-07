import { Module } from '@nestjs/common';
import { SuperadminNotificationsUsageController } from './usage-controllers/superadmin-notifications-usage.controller.ts';
import { SuperadminNotificationsUsageService } from './usage-services/superadmin-notifications-usage.service.ts';

@Module({
  controllers: [SuperadminNotificationsUsageController],
  providers: [SuperadminNotificationsUsageService],
  exports: [SuperadminNotificationsUsageService],
})
export class NotificationsUsageModule {}
