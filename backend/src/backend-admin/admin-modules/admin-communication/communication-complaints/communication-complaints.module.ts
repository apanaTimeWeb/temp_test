// RESPONSIBILITY: NestJS module wiring for communication-complaints: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> CommunicationComplaintsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminCommunicationComplaintsQueryController } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-controllers/admin-communication-complaints-query.controller.js';
import { AdminCommunicationComplaintsCommandController } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-controllers/admin-communication-complaints-command.controller.js';
import { AdminCommunicationComplaintsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints.repository.js';
import { AdminCommunicationComplaintsService } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-services/admin-communication-complaints.service.js';

@Module({
  controllers: [AdminCommunicationComplaintsQueryController, AdminCommunicationComplaintsCommandController],
  providers: [AdminCommunicationComplaintsRepository, AdminCommunicationComplaintsService],
  exports: [AdminCommunicationComplaintsService],
})
export class CommunicationComplaintsModule {}
