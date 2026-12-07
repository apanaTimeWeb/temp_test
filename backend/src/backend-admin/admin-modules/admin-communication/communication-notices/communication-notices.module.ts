import { Module } from '@nestjs/common';
import {
  AdminCommunicationNoticesCommandController,
  AdminCommunicationNoticesQueryController,
} from './notices-controllers/admin-communication-notices.controller.ts';
import { AdminCommunicationNoticesRepository } from './notices-repositories/admin-communication-notices.repository.ts';
import { AdminCommunicationNoticesService } from './notices-services/admin-communication-notices.service.ts';

@Module({
  controllers: [AdminCommunicationNoticesQueryController, AdminCommunicationNoticesCommandController],
  providers: [AdminCommunicationNoticesRepository, AdminCommunicationNoticesService],
  exports: [AdminCommunicationNoticesService],
})
export class CommunicationNoticesModule {}
