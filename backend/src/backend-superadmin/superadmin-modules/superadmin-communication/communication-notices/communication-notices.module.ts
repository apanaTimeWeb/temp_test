import { Module } from '@nestjs/common';
import { SuperadminCommunicationNoticesController } from './notices-controllers/superadmin-communication-notices.controller.ts';
import { SuperadminCommunicationNoticesService } from './notices-services/superadmin-communication-notices.service.ts';

@Module({
  controllers: [SuperadminCommunicationNoticesController],
  providers: [SuperadminCommunicationNoticesService],
  exports: [SuperadminCommunicationNoticesService],
})
export class CommunicationNoticesModule {}
