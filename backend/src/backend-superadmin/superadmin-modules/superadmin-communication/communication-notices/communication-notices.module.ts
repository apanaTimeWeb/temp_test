// RESPONSIBILITY: NestJS module wiring for communication-notices: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> CommunicationNoticesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCommunicationNoticesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-controllers/superadmin-communication-notices-query.controller.js';
import { SuperadminCommunicationNoticesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-controllers/superadmin-communication-notices-command.controller.js';
import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';
import { SuperadminCommunicationNoticesOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview.repository.js';

@Module({
  controllers: [SuperadminCommunicationNoticesQueryController, SuperadminCommunicationNoticesCommandController],
  providers: [SuperadminCommunicationNoticesOverviewRepository, SuperadminCommunicationNoticesService],
  exports: [SuperadminCommunicationNoticesService],
})
export class CommunicationNoticesModule {}
