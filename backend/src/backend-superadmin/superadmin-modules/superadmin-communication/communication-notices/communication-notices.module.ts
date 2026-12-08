import { Module } from '@nestjs/common';
import { SuperadminCommunicationNoticesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-controllers/superadmin-communication-notices-query.controller.js';
import { SuperadminCommunicationNoticesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-controllers/superadmin-communication-notices-command.controller.js';
import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

@Module({
  controllers: [SuperadminCommunicationNoticesQueryController, SuperadminCommunicationNoticesCommandController],
  providers: [SuperadminCommunicationNoticesService],
  exports: [SuperadminCommunicationNoticesService],
})
export class CommunicationNoticesModule {}
