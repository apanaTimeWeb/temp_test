// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-notification-center (Rule 0A.2).
// FLOW: CommunicationNotificationCenterModule -> ManagerCommunicationModule
import { Module } from '@nestjs/common';
import {
  ManagerCommunicationNotificationCenterCommandController,
  ManagerCommunicationNotificationCenterQueryController,
} from './notification-center-controllers/manager-communication-notification-center.controller.ts';
import { ManagerCommunicationNotificationCenterRepository } from './notification-center-repositories/manager-communication-notification-center.repository.ts';
import { ManagerCommunicationNotificationCenterService } from './notification-center-services/manager-communication-notification-center.service.ts';

@Module({
  controllers: [
    ManagerCommunicationNotificationCenterQueryController,
    ManagerCommunicationNotificationCenterCommandController,
  ],
  providers: [ManagerCommunicationNotificationCenterRepository, ManagerCommunicationNotificationCenterService],
  exports: [ManagerCommunicationNotificationCenterService],
})
export class CommunicationNotificationCenterModule {}
