// RESPONSIBILITY: Superadmin module artifact for support-tickets.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminSupportTicketsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-controllers/superadmin-support-tickets-query.controller.js';
import { SuperadminSupportTicketsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-controllers/superadmin-support-tickets-command.controller.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';
import { SuperadminSupportTicketsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.repository.js';

@Module({
  controllers: [SuperadminSupportTicketsQueryController, SuperadminSupportTicketsCommandController],
  providers: [SuperadminSupportTicketsSearchRepository, SuperadminSupportTicketsService],
  exports: [SuperadminSupportTicketsService],
})
export class SupportTicketsModule {}
