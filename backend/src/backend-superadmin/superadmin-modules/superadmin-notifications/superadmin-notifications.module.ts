import { Module } from '@nestjs/common';
import { NotificationsDeliveryLogsModule } from './notifications-delivery-logs/notifications-delivery-logs.module.ts';
import { NotificationsOverviewDispatchModule } from './notifications-overview-dispatch/notifications-overview-dispatch.module.ts';
import { NotificationsTemplatesModule } from './notifications-templates/notifications-templates.module.ts';
import { NotificationsUsageModule } from './notifications-usage/notifications-usage.module.ts';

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
