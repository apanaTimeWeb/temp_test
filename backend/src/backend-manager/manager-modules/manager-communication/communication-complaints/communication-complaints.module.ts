// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-complaints (Rule 0A.2).
// FLOW: manager domain aggregator module -> CommunicationComplaintsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerCommunicationComplaintsQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-controllers/manager-communication-complaints-query.controller.js';
import { ManagerCommunicationComplaintsCommandController } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-controllers/manager-communication-complaints-command.controller.js';
import { ManagerCommunicationComplaintsReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-read.repository.js';
import { ManagerCommunicationComplaintsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints.repository.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';

@Module({
  controllers: [ManagerCommunicationComplaintsQueryController, ManagerCommunicationComplaintsCommandController],
  providers: [ManagerCommunicationComplaintsReadRepository, ManagerCommunicationComplaintsRepository, ManagerCommunicationComplaintsService],
  exports: [ManagerCommunicationComplaintsService],
})
export class CommunicationComplaintsModule {}
