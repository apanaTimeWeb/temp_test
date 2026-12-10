// RESPONSIBILITY: NestJS module wiring for communication-whatsapp-templates: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> CommunicationWhatsappTemplatesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminCommunicationWhatsappTemplatesQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-controllers/admin-communication-whatsapp-templates-query.controller.js';
import { AdminCommunicationWhatsappTemplatesCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-controllers/admin-communication-whatsapp-templates-command.controller.js';
import { AdminCommunicationWhatsappTemplatesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.js';
import { AdminCommunicationWhatsappTemplatesService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-services/admin-communication-whatsapp-templates.service.js';

@Module({
  controllers: [AdminCommunicationWhatsappTemplatesQueryController, AdminCommunicationWhatsappTemplatesCommandController],
  providers: [AdminCommunicationWhatsappTemplatesRepository, AdminCommunicationWhatsappTemplatesService],
  exports: [AdminCommunicationWhatsappTemplatesService],
})
export class CommunicationWhatsappTemplatesModule {}
