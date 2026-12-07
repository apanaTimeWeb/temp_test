import { Module } from '@nestjs/common';
import { SuperadminNotificationsTemplatesController } from './templates-controllers/superadmin-notifications-templates.controller.ts';
import { SuperadminNotificationsTemplatesRepository } from './templates-repositories/superadmin-notifications-templates.repository.ts';
import { SuperadminNotificationsTemplatesService } from './templates-services/superadmin-notifications-templates.service.ts';

@Module({
  controllers: [SuperadminNotificationsTemplatesController],
  providers: [SuperadminNotificationsTemplatesRepository, SuperadminNotificationsTemplatesService],
  exports: [SuperadminNotificationsTemplatesRepository, SuperadminNotificationsTemplatesService],
})
export class NotificationsTemplatesModule {}
