import { Module } from '@nestjs/common';
import { SuperadminNotificationsTemplatesController } from './templates-controllers/superadmin-notifications-templates.controller.ts';
import { SuperadminNotificationsTemplatesService } from './templates-services/superadmin-notifications-templates.service.ts';

@Module({
  controllers: [SuperadminNotificationsTemplatesController],
  providers: [SuperadminNotificationsTemplatesService],
  exports: [SuperadminNotificationsTemplatesService],
})
export class NotificationsTemplatesModule {}
