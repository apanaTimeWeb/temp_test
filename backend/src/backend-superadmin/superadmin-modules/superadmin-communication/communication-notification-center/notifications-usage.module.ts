// RESPONSIBILITY: NestJS module wiring for notifications-usage: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> NotificationsUsageModule -> controllers/providers

import { Module } from '@nestjs/common';

import {
  SuperadminNotificationsAccountsController,
  SuperadminNotificationsUsageController,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-controllers/superadmin-notifications-usage.controller.js';
import { SuperadminNotificationsUsageRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-repositories/superadmin-notifications-usage.repository.js';
import { SuperadminNotificationsUsageService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-services/superadmin-notifications-usage.service.js';

@Module({
  controllers: [SuperadminNotificationsUsageController, SuperadminNotificationsAccountsController],
  providers: [SuperadminNotificationsUsageRepository, SuperadminNotificationsUsageService],
  exports: [SuperadminNotificationsUsageRepository, SuperadminNotificationsUsageService],
})
export class NotificationsUsageModule {}
