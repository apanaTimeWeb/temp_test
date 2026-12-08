// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-complaints (Rule 0A.2).
// FLOW: CommunicationComplaintsModule -> ManagerCommunicationModule
import { Module } from '@nestjs/common';
import {
  ManagerCommunicationComplaintsCommandController,
  ManagerCommunicationComplaintsQueryController,
} from './complaints-controllers/manager-communication-complaints.controller.ts';
import { ManagerCommunicationComplaintsRepository } from './complaints-repositories/manager-communication-complaints.repository.ts';
import { ManagerCommunicationComplaintsService } from './complaints-services/manager-communication-complaints.service.ts';

@Module({
  controllers: [ManagerCommunicationComplaintsQueryController, ManagerCommunicationComplaintsCommandController],
  providers: [ManagerCommunicationComplaintsRepository, ManagerCommunicationComplaintsService],
  exports: [ManagerCommunicationComplaintsService],
})
export class CommunicationComplaintsModule {}
