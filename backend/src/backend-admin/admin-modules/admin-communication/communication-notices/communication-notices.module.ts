// RESPONSIBILITY: NestJS module wiring for communication-notices: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> CommunicationNoticesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminCommunicationNoticesQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-controllers/admin-communication-notices-query.controller.js';
import { AdminCommunicationNoticesCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-controllers/admin-communication-notices-command.controller.js';
import { AdminCommunicationNoticesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices.repository.js';
import { AdminCommunicationNoticesService } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices.service.js';

@Module({
  controllers: [AdminCommunicationNoticesQueryController, AdminCommunicationNoticesCommandController],
  providers: [AdminCommunicationNoticesRepository, AdminCommunicationNoticesService],
  exports: [AdminCommunicationNoticesService],
})
export class CommunicationNoticesModule {}
