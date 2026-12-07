import { Module } from '@nestjs/common';
import { SuperadminNotificationsOverviewDispatchController } from './overview-dispatch-controllers/superadmin-notifications-overview-dispatch.controller.ts';
import { SuperadminNotificationsOverviewDispatchService } from './overview-dispatch-services/superadmin-notifications-overview-dispatch.service.ts';

@Module({
  controllers: [SuperadminNotificationsOverviewDispatchController],
  providers: [SuperadminNotificationsOverviewDispatchService],
  exports: [SuperadminNotificationsOverviewDispatchService],
})
export class NotificationsOverviewDispatchModule {}
