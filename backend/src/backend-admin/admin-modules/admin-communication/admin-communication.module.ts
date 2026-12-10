// RESPONSIBILITY: NestJS module wiring for admin-communication.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AdminCommunicationDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { CommunicationComplaintsModule } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/communication-complaints.module.js';
import { CommunicationNoticesModule } from '@/backend-admin/admin-modules/admin-communication/communication-notices/communication-notices.module.js';
import { CommunicationNotificationCenterModule } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/communication-notification-center.module.js';
import { CommunicationWhatsappLogsModule } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/communication-whatsapp-logs.module.js';
import { CommunicationWhatsappTemplatesModule } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/communication-whatsapp-templates.module.js';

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
