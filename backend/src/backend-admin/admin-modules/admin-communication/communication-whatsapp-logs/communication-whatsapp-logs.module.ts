import { Module } from '@nestjs/common';
import {
  AdminCommunicationWhatsappLogsCommandController,
  AdminCommunicationWhatsappLogsQueryController,
} from './whatsapp-logs-controllers/admin-communication-whatsapp-logs.controller.ts';
import { AdminCommunicationWhatsappLogsRepository } from './whatsapp-logs-repositories/admin-communication-whatsapp-logs.repository.ts';
import { AdminCommunicationWhatsappLogsService } from './whatsapp-logs-services/admin-communication-whatsapp-logs.service.ts';

@Module({
  controllers: [AdminCommunicationWhatsappLogsQueryController, AdminCommunicationWhatsappLogsCommandController],
  providers: [AdminCommunicationWhatsappLogsRepository, AdminCommunicationWhatsappLogsService],
  exports: [AdminCommunicationWhatsappLogsService],
})
export class CommunicationWhatsappLogsModule {}
