// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-complaints (Rule 0A.2).
// FLOW: CommunicationComplaintsModule -> ManagerCommunicationModule
import { Module } from '@nestjs/common';
import {
  ManagerCommunicationComplaintsCommandController,
  ManagerCommunicationComplaintsQueryController,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-controllers/manager-communication-complaints.controller.js';
import { ManagerCommunicationComplaintsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints.repository.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';

@Module({
  controllers: [ManagerCommunicationComplaintsQueryController, ManagerCommunicationComplaintsCommandController],
  providers: [ManagerCommunicationComplaintsRepository, ManagerCommunicationComplaintsService],
  exports: [ManagerCommunicationComplaintsService],
})
export class CommunicationComplaintsModule {}
