// RESPONSIBILITY: Superadmin module artifact for notifications-usage.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminNotificationsUsageController } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/usage-controllers/superadmin-notifications-usage.controller.js';
import { SuperadminNotificationsUsageRepository } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/usage-repositories/superadmin-notifications-usage.repository.js';
import { SuperadminNotificationsUsageService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/usage-services/superadmin-notifications-usage.service.js';

@Module({
  controllers: [SuperadminNotificationsUsageController],
  providers: [SuperadminNotificationsUsageRepository, SuperadminNotificationsUsageService],
  exports: [SuperadminNotificationsUsageRepository, SuperadminNotificationsUsageService],
})
export class NotificationsUsageModule {}
