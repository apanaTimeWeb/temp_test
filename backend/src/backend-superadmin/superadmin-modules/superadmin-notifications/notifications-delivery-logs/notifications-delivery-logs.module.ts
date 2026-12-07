import { Module } from '@nestjs/common';
import { SuperadminNotificationsDeliveryLogsController } from './delivery-logs-controllers/superadmin-notifications-delivery-logs.controller.ts';
import { SuperadminNotificationsDeliveryLogsRepository } from './delivery-logs-repositories/superadmin-notifications-delivery-logs.repository.ts';
import { SuperadminNotificationsDeliveryLogsService } from './delivery-logs-services/superadmin-notifications-delivery-logs.service.ts';

@Module({
  controllers: [SuperadminNotificationsDeliveryLogsController],
  providers: [SuperadminNotificationsDeliveryLogsRepository, SuperadminNotificationsDeliveryLogsService],
  exports: [SuperadminNotificationsDeliveryLogsRepository, SuperadminNotificationsDeliveryLogsService],
})
export class NotificationsDeliveryLogsModule {}
