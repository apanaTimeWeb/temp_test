import { Module } from '@nestjs/common';
import { SuperadminNotificationsDeliveryLogsController } from './delivery-logs-controllers/superadmin-notifications-delivery-logs.controller.ts';
import { SuperadminNotificationsDeliveryLogsService } from './delivery-logs-services/superadmin-notifications-delivery-logs.service.ts';

@Module({
  controllers: [SuperadminNotificationsDeliveryLogsController],
  providers: [SuperadminNotificationsDeliveryLogsService],
  exports: [SuperadminNotificationsDeliveryLogsService],
})
export class NotificationsDeliveryLogsModule {}
