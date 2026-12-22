// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-whatsapp-logs (Rule 0A.2).
// FLOW: manager domain aggregator module -> CommunicationWhatsappLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerCommunicationWhatsappLogsCommandController } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-controllers/manager-communication-whatsapp-logs-command.controller.js';
import { ManagerCommunicationWhatsappLogsQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-controllers/manager-communication-whatsapp-logs-query.controller.js';
import { ManagerCommunicationWhatsappLogsReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-read.repository.js';
import { ManagerCommunicationWhatsappLogsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.js';
import { ManagerCommunicationWhatsappLogsService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-services/manager-communication-whatsapp-logs.service.js';

@Module({
  controllers: [ManagerCommunicationWhatsappLogsQueryController, ManagerCommunicationWhatsappLogsCommandController],
  providers: [
    ManagerCommunicationWhatsappLogsReadRepository,
    ManagerCommunicationWhatsappLogsRepository,
    ManagerCommunicationWhatsappLogsService,
  ],
  exports: [ManagerCommunicationWhatsappLogsService],
})
export class CommunicationWhatsappLogsModule {}
