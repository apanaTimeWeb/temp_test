// RESPONSIBILITY: NestJS module wiring for support-tickets with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> SupportTicketsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSupportTicketsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-controllers/superadmin-support-tickets-command.controller.js';
import { SuperadminSupportTicketsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-controllers/superadmin-support-tickets-query.controller.js';
import { SuperadminSupportTicketsAccessLeaseRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-access-lease.helper.js';
import { SuperadminSupportTicketsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.repository.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminSupportTicketsQueryController,
    SuperadminSupportTicketsCommandController,
  ],
  providers: [
    SuperadminSupportTicketsSearchRepository,
    SuperadminSupportTicketsAccessLeaseRepository,
    {
      provide: SuperadminSupportTicketsService,
      useFactory: (repo: SuperadminSupportTicketsSearchRepository, leaseRepo: SuperadminSupportTicketsAccessLeaseRepository) =>
        new SuperadminSupportTicketsService(repo, leaseRepo),
      inject: [SuperadminSupportTicketsSearchRepository, SuperadminSupportTicketsAccessLeaseRepository],
    },
  ],
  exports: [SuperadminSupportTicketsService],
})
export class SupportTicketsModule {}
