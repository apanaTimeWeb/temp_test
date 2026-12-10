// RESPONSIBILITY: Superadmin module artifact for notifications-delivery-logs.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminNotificationsDeliveryLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/delivery-logs-controllers/superadmin-notifications-delivery-logs.controller.js';
import { SuperadminNotificationsDeliveryLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/delivery-logs-repositories/superadmin-notifications-delivery-logs.repository.js';
import { SuperadminNotificationsDeliveryLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/delivery-logs-services/superadmin-notifications-delivery-logs.service.js';

@Module({
  controllers: [SuperadminNotificationsDeliveryLogsController],
  providers: [SuperadminNotificationsDeliveryLogsRepository, SuperadminNotificationsDeliveryLogsService],
  exports: [SuperadminNotificationsDeliveryLogsRepository, SuperadminNotificationsDeliveryLogsService],
})
export class NotificationsDeliveryLogsModule {}
