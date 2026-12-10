// RESPONSIBILITY: NestJS module wiring for notifications-usage: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> NotificationsUsageModule -> controllers/providers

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
