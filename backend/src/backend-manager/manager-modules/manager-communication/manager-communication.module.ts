// RESPONSIBILITY: Pure aggregator NestJS module for manager-communication (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerCommunicationModule -> controllers/providers

import { Module } from '@nestjs/common';

import { CommunicationComplaintsModule } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/communication-complaints.module.js';
import { CommunicationNotificationCenterModule } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/communication-notification-center.module.js';
import { CommunicationWhatsappLogsModule } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/communication-whatsapp-logs.module.js';
import { CommunicationWhatsappTemplatesModule } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/communication-whatsapp-templates.module.js';

@Module({
  imports: [CommunicationComplaintsModule, CommunicationNotificationCenterModule, CommunicationWhatsappLogsModule, CommunicationWhatsappTemplatesModule],
  exports: [CommunicationComplaintsModule, CommunicationNotificationCenterModule, CommunicationWhatsappLogsModule, CommunicationWhatsappTemplatesModule],
})
export class ManagerCommunicationModule {}
