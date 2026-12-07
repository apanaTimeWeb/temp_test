import { Module } from '@nestjs/common';
import { SuperadminNotificationsUsageController } from './usage-controllers/superadmin-notifications-usage.controller.ts';
import { SuperadminNotificationsUsageRepository } from './usage-repositories/superadmin-notifications-usage.repository.ts';
import { SuperadminNotificationsUsageService } from './usage-services/superadmin-notifications-usage.service.ts';

@Module({
  controllers: [SuperadminNotificationsUsageController],
  providers: [SuperadminNotificationsUsageRepository, SuperadminNotificationsUsageService],
  exports: [SuperadminNotificationsUsageRepository, SuperadminNotificationsUsageService],
})
export class NotificationsUsageModule {}
