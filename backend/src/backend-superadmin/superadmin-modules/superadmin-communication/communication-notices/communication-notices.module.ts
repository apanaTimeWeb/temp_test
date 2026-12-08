import { Module } from '@nestjs/common';
import { SuperadminCommunicationNoticesController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-controllers/superadmin-communication-notices.controller.js';
import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

@Module({
  controllers: [SuperadminCommunicationNoticesController],
  providers: [SuperadminCommunicationNoticesService],
  exports: [SuperadminCommunicationNoticesService],
})
export class CommunicationNoticesModule {}
