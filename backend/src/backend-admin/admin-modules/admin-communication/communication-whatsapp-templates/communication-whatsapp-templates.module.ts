import { Module } from '@nestjs/common';
import {
  AdminCommunicationWhatsappTemplatesCommandController,
  AdminCommunicationWhatsappTemplatesQueryController,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-controllers/admin-communication-whatsapp-templates.controller.js';
import { AdminCommunicationWhatsappTemplatesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.js';
import { AdminCommunicationWhatsappTemplatesService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-services/admin-communication-whatsapp-templates.service.js';

@Module({
  controllers: [AdminCommunicationWhatsappTemplatesQueryController, AdminCommunicationWhatsappTemplatesCommandController],
  providers: [AdminCommunicationWhatsappTemplatesRepository, AdminCommunicationWhatsappTemplatesService],
  exports: [AdminCommunicationWhatsappTemplatesService],
})
export class CommunicationWhatsappTemplatesModule {}
