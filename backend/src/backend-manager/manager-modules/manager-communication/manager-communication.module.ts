// RESPONSIBILITY: Pure aggregator NestJS module for manager-communication (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerCommunicationModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { CommunicationComplaintsModule } from './communication-complaints/communication-complaints.module.ts';
import { CommunicationNotificationCenterModule } from './communication-notification-center/communication-notification-center.module.ts';
import { CommunicationWhatsappLogsModule } from './communication-whatsapp-logs/communication-whatsapp-logs.module.ts';
import { CommunicationWhatsappTemplatesModule } from './communication-whatsapp-templates/communication-whatsapp-templates.module.ts';

@Module({
  imports: [CommunicationComplaintsModule, CommunicationNotificationCenterModule, CommunicationWhatsappLogsModule, CommunicationWhatsappTemplatesModule],
  exports: [CommunicationComplaintsModule, CommunicationNotificationCenterModule, CommunicationWhatsappLogsModule, CommunicationWhatsappTemplatesModule],
})
export class ManagerCommunicationModule {}
