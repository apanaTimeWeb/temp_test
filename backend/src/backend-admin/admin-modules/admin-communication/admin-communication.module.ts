import { Module } from '@nestjs/common';
import { CommunicationComplaintsModule } from './communication-complaints/communication-complaints.module.ts';
import { CommunicationNoticesModule } from './communication-notices/communication-notices.module.ts';
import { CommunicationNotificationCenterModule } from './communication-notification-center/communication-notification-center.module.ts';
import { CommunicationWhatsappLogsModule } from './communication-whatsapp-logs/communication-whatsapp-logs.module.ts';
import { CommunicationWhatsappTemplatesModule } from './communication-whatsapp-templates/communication-whatsapp-templates.module.ts';

@Module({
  imports: [
    CommunicationNoticesModule,
    CommunicationComplaintsModule,
    CommunicationWhatsappTemplatesModule,
    CommunicationWhatsappLogsModule,
    CommunicationNotificationCenterModule,
  ],
  exports: [
    CommunicationNoticesModule,
    CommunicationComplaintsModule,
    CommunicationWhatsappTemplatesModule,
    CommunicationWhatsappLogsModule,
    CommunicationNotificationCenterModule,
  ],
})
export class AdminCommunicationDomainModule {}
