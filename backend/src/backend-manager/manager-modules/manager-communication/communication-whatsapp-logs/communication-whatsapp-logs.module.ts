// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-whatsapp-logs (Rule 0A.2).
// FLOW: CommunicationWhatsappLogsModule -> ManagerCommunicationModule
import { Module } from '@nestjs/common';
import {
  ManagerCommunicationWhatsappLogsCommandController,
  ManagerCommunicationWhatsappLogsQueryController,
} from './whatsapp-logs-controllers/manager-communication-whatsapp-logs.controller.ts';
import { ManagerCommunicationWhatsappLogsRepository } from './whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.ts';
import { ManagerCommunicationWhatsappLogsService } from './whatsapp-logs-services/manager-communication-whatsapp-logs.service.ts';

@Module({
  controllers: [ManagerCommunicationWhatsappLogsQueryController, ManagerCommunicationWhatsappLogsCommandController],
  providers: [ManagerCommunicationWhatsappLogsRepository, ManagerCommunicationWhatsappLogsService],
  exports: [ManagerCommunicationWhatsappLogsService],
})
export class CommunicationWhatsappLogsModule {}
