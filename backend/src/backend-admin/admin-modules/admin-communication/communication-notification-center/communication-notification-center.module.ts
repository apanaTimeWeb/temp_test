import { Module } from '@nestjs/common';
import {
  AdminCommunicationNotificationCenterCommandController,
  AdminCommunicationNotificationCenterQueryController,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-controllers/admin-communication-notification-center.controller.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';

@Module({
  controllers: [AdminCommunicationNotificationCenterQueryController, AdminCommunicationNotificationCenterCommandController],
  providers: [AdminCommunicationNotificationCenterRepository, AdminCommunicationNotificationCenterService],
  exports: [AdminCommunicationNotificationCenterService],
})
export class CommunicationNotificationCenterModule {}
