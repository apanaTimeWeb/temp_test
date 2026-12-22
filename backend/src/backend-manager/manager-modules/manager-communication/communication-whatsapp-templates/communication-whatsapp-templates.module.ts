// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-whatsapp-templates (Rule 0A.2).
// FLOW: manager domain aggregator module -> CommunicationWhatsappTemplatesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerCommunicationWhatsappTemplatesCommandController } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-controllers/manager-communication-whatsapp-templates-command.controller.js';
import { ManagerCommunicationWhatsappTemplatesQueryController } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-controllers/manager-communication-whatsapp-templates.controller.js';
import { ManagerCommunicationWhatsappTemplatesReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates-read.repository.js';
import { ManagerCommunicationWhatsappTemplatesRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.js';
import { ManagerCommunicationWhatsappTemplatesService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-services/manager-communication-whatsapp-templates.service.js';

@Module({
  controllers: [
    ManagerCommunicationWhatsappTemplatesQueryController,
    ManagerCommunicationWhatsappTemplatesCommandController,
  ],
  providers: [
    ManagerCommunicationWhatsappTemplatesReadRepository,
    ManagerCommunicationWhatsappTemplatesRepository,
    ManagerCommunicationWhatsappTemplatesService,
  ],
  exports: [ManagerCommunicationWhatsappTemplatesService],
})
export class CommunicationWhatsappTemplatesModule {}
