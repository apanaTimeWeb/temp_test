import { Module } from '@nestjs/common';
import {
  AdminCommunicationComplaintsCommandController,
  AdminCommunicationComplaintsQueryController,
} from './complaints-controllers/admin-communication-complaints.controller.ts';
import { AdminCommunicationComplaintsRepository } from './complaints-repositories/admin-communication-complaints.repository.ts';
import { AdminCommunicationComplaintsService } from './complaints-services/admin-communication-complaints.service.ts';

@Module({
  controllers: [AdminCommunicationComplaintsQueryController, AdminCommunicationComplaintsCommandController],
  providers: [AdminCommunicationComplaintsRepository, AdminCommunicationComplaintsService],
  exports: [AdminCommunicationComplaintsService],
})
export class CommunicationComplaintsModule {}
