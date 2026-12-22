// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-notification-center (Rule 0A.2).
// FLOW: manager domain aggregator module -> CommunicationNotificationCenterModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerCommunicationNotificationCenterCommandController } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-controllers/manager-communication-notification-center-command.controller.js';
import { ManagerCommunicationNotificationCenterQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-controllers/manager-communication-notification-center-query.controller.js';
import { ManagerCommunicationNotificationCenterReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-read.repository.js';
import { ManagerCommunicationNotificationCenterRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center.repository.js';
import { ManagerCommunicationNotificationCenterService } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-services/manager-communication-notification-center.service.js';

@Module({
  controllers: [
    ManagerCommunicationNotificationCenterQueryController,
    ManagerCommunicationNotificationCenterCommandController,
  ],
  providers: [
    ManagerCommunicationNotificationCenterReadRepository,
    ManagerCommunicationNotificationCenterRepository,
    ManagerCommunicationNotificationCenterService,
  ],
  exports: [ManagerCommunicationNotificationCenterService],
})
export class CommunicationNotificationCenterModule {}
