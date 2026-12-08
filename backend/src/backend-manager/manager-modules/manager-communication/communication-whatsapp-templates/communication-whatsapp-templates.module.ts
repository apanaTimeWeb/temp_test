// RESPONSIBILITY: Autonomous sub-module NestJS registration for communication-whatsapp-templates (Rule 0A.2).
// FLOW: CommunicationWhatsappTemplatesModule -> ManagerCommunicationModule
import { Module } from '@nestjs/common';
import { ManagerCommunicationWhatsappTemplatesQueryController } from './whatsapp-templates-controllers/manager-communication-whatsapp-templates.controller.ts';
import { ManagerCommunicationWhatsappTemplatesRepository } from './whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.ts';
import { ManagerCommunicationWhatsappTemplatesService } from './whatsapp-templates-services/manager-communication-whatsapp-templates.service.ts';

@Module({
  controllers: [ManagerCommunicationWhatsappTemplatesQueryController],
  providers: [ManagerCommunicationWhatsappTemplatesRepository, ManagerCommunicationWhatsappTemplatesService],
  exports: [ManagerCommunicationWhatsappTemplatesService],
})
export class CommunicationWhatsappTemplatesModule {}
