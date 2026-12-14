// RESPONSIBILITY: NestJS module wiring for notifications-delivery-logs: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> NotificationsDeliveryLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminNotificationsDeliveryLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-controllers/superadmin-notifications-delivery-logs.controller.js';
import { SuperadminNotificationsDeliveryLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-repositories/superadmin-notifications-delivery-logs.repository.js';
import { SuperadminNotificationsDeliveryLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-services/superadmin-notifications-delivery-logs.service.js';

@Module({
  controllers: [SuperadminNotificationsDeliveryLogsController],
  providers: [SuperadminNotificationsDeliveryLogsRepository, SuperadminNotificationsDeliveryLogsService],
  exports: [SuperadminNotificationsDeliveryLogsRepository, SuperadminNotificationsDeliveryLogsService],
})
export class NotificationsDeliveryLogsModule {}
