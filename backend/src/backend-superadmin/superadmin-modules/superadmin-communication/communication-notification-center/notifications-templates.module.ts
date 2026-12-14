// RESPONSIBILITY: NestJS module wiring for notifications-templates: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> NotificationsTemplatesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminNotificationsTemplatesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-controllers/superadmin-notifications-templates-query.controller.js';
import { SuperadminNotificationsTemplatesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-controllers/superadmin-notifications-templates-command.controller.js';
import { SuperadminNotificationsTemplatesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates.repository.js';
import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-services/superadmin-notifications-templates.service.js';

@Module({
  controllers: [SuperadminNotificationsTemplatesQueryController, SuperadminNotificationsTemplatesCommandController],
  providers: [SuperadminNotificationsTemplatesRepository, SuperadminNotificationsTemplatesService],
  exports: [SuperadminNotificationsTemplatesRepository, SuperadminNotificationsTemplatesService],
})
export class NotificationsTemplatesModule {}
