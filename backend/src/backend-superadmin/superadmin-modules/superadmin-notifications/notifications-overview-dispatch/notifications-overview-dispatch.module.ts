import { Module } from '@nestjs/common';
import { SuperadminNotificationsOverviewDispatchQueryController, SuperadminNotificationsOverviewDispatchCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-controllers/superadmin-notifications-overview-dispatch.controller.js';
import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

@Module({
  controllers: [SuperadminNotificationsOverviewDispatchQueryController, SuperadminNotificationsOverviewDispatchCommandController],
  providers: [SuperadminNotificationsOverviewDispatchService],
  exports: [SuperadminNotificationsOverviewDispatchService],
})
export class NotificationsOverviewDispatchModule {}
