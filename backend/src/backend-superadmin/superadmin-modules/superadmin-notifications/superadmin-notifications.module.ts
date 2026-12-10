// RESPONSIBILITY: NestJS module wiring for superadmin-notifications.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminNotificationsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { NotificationsDeliveryLogsModule } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/notifications-delivery-logs.module.js';
import { NotificationsOverviewDispatchModule } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/notifications-overview-dispatch.module.js';
import { NotificationsTemplatesModule } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates/notifications-templates.module.js';
import { NotificationsUsageModule } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/notifications-usage.module.js';

@Module({
  imports: [
    NotificationsOverviewDispatchModule,
    NotificationsTemplatesModule,
    NotificationsDeliveryLogsModule,
    NotificationsUsageModule,
  ],
  exports: [
    NotificationsOverviewDispatchModule,
    NotificationsTemplatesModule,
    NotificationsDeliveryLogsModule,
    NotificationsUsageModule,
  ],
})
export class SuperadminNotificationsModule {}
