// RESPONSIBILITY: NestJS module wiring for notifications-overview-dispatch: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> NotificationsOverviewDispatchModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminNotificationsOverviewDispatchQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-controllers/superadmin-notifications-overview-dispatch-query.controller.js';
import { SuperadminNotificationsOverviewDispatchCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-controllers/superadmin-notifications-overview-dispatch-command.controller.js';
import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';
import { SuperadminNotificationsOverviewDispatchReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.js';

@Module({
  controllers: [SuperadminNotificationsOverviewDispatchQueryController, SuperadminNotificationsOverviewDispatchCommandController],
  providers: [SuperadminNotificationsOverviewDispatchReadRepository, SuperadminNotificationsOverviewDispatchService],
  exports: [SuperadminNotificationsOverviewDispatchService],
})
export class NotificationsOverviewDispatchModule {}
