import { Module } from '@nestjs/common';
import { SuperadminNotificationsOverviewDispatchQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-controllers/superadmin-notifications-overview-dispatch-query.controller.js';
import { SuperadminNotificationsOverviewDispatchCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-controllers/superadmin-notifications-overview-dispatch-command.controller.js';
import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

@Module({
  controllers: [SuperadminNotificationsOverviewDispatchQueryController, SuperadminNotificationsOverviewDispatchCommandController],
  providers: [SuperadminNotificationsOverviewDispatchService],
  exports: [SuperadminNotificationsOverviewDispatchService],
})
export class NotificationsOverviewDispatchModule {}
