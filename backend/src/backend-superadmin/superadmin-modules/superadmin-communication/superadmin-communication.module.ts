// RESPONSIBILITY: NestJS module wiring for superadmin-communication.module.ts: aggregates all communication, notification, and messaging wallet sub-modules.
// FLOW: BackendSuperadminModule -> SuperadminCommunicationModule -> child sub-modules

import { Module } from '@nestjs/common';

import { CommunicationNoticesModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/communication-notices.module.js';
import { MessagingWalletsCreditOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/messaging-wallets-credit-overview.module.js';
import { NotificationsDeliveryLogsModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/notifications-delivery-logs.module.js';
import { NotificationsOverviewDispatchModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/notifications-overview-dispatch.module.js';
import { NotificationsTemplatesModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/notifications-templates.module.js';
import { NotificationsUsageModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/notifications-usage.module.js';

const SUPERADMIN_COMMUNICATION_SUBMODULES = [
  CommunicationNoticesModule,
  NotificationsOverviewDispatchModule,
  NotificationsDeliveryLogsModule,
  NotificationsTemplatesModule,
  NotificationsUsageModule,
  MessagingWalletsCreditOverviewModule,
] as const;

@Module({
  imports: [...SUPERADMIN_COMMUNICATION_SUBMODULES],
  exports: [...SUPERADMIN_COMMUNICATION_SUBMODULES],
})
export class SuperadminCommunicationModule {}
