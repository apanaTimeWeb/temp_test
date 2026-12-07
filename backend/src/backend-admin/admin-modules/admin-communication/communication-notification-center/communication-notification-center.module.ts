import { Module } from '@nestjs/common';
import {
  AdminCommunicationNotificationCenterCommandController,
  AdminCommunicationNotificationCenterQueryController,
} from './notification-center-controllers/admin-communication-notification-center.controller.ts';
import { AdminCommunicationNotificationCenterRepository } from './notification-center-repositories/admin-communication-notification-center.repository.ts';
import { AdminCommunicationNotificationCenterService } from './notification-center-services/admin-communication-notification-center.service.ts';

@Module({
  controllers: [AdminCommunicationNotificationCenterQueryController, AdminCommunicationNotificationCenterCommandController],
  providers: [AdminCommunicationNotificationCenterRepository, AdminCommunicationNotificationCenterService],
  exports: [AdminCommunicationNotificationCenterService],
})
export class CommunicationNotificationCenterModule {}
