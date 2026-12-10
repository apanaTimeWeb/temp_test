// RESPONSIBILITY: NestJS module wiring for communication-notification-center: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> CommunicationNotificationCenterModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminCommunicationNotificationCenterQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-controllers/admin-communication-notification-center-query.controller.js';
import { AdminCommunicationNotificationCenterCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-controllers/admin-communication-notification-center-command.controller.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';

@Module({
  controllers: [AdminCommunicationNotificationCenterQueryController, AdminCommunicationNotificationCenterCommandController],
  providers: [AdminCommunicationNotificationCenterRepository, AdminCommunicationNotificationCenterService],
  exports: [AdminCommunicationNotificationCenterService],
})
export class CommunicationNotificationCenterModule {}
