// RESPONSIBILITY: NestJS module wiring for communication-whatsapp-logs: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> CommunicationWhatsappLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminCommunicationWhatsappLogsQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-controllers/admin-communication-whatsapp-logs-query.controller.js';
import { AdminCommunicationWhatsappLogsCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-controllers/admin-communication-whatsapp-logs-command.controller.js';
import { AdminCommunicationWhatsappLogsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs.repository.js';
import { AdminCommunicationWhatsappLogsService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-services/admin-communication-whatsapp-logs.service.js';

@Module({
  controllers: [AdminCommunicationWhatsappLogsQueryController, AdminCommunicationWhatsappLogsCommandController],
  providers: [AdminCommunicationWhatsappLogsRepository, AdminCommunicationWhatsappLogsService],
  exports: [AdminCommunicationWhatsappLogsService],
})
export class CommunicationWhatsappLogsModule {}
