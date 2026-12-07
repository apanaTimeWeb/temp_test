import { Module } from '@nestjs/common';
import {
  AdminCommunicationWhatsappTemplatesCommandController,
  AdminCommunicationWhatsappTemplatesQueryController,
} from './whatsapp-templates-controllers/admin-communication-whatsapp-templates.controller.ts';
import { AdminCommunicationWhatsappTemplatesRepository } from './whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.ts';
import { AdminCommunicationWhatsappTemplatesService } from './whatsapp-templates-services/admin-communication-whatsapp-templates.service.ts';

@Module({
  controllers: [AdminCommunicationWhatsappTemplatesQueryController, AdminCommunicationWhatsappTemplatesCommandController],
  providers: [AdminCommunicationWhatsappTemplatesRepository, AdminCommunicationWhatsappTemplatesService],
  exports: [AdminCommunicationWhatsappTemplatesService],
})
export class CommunicationWhatsappTemplatesModule {}
