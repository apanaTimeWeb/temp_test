import { Module } from '@nestjs/common';
import { SuperadminSupportTicketsController } from './tickets-controllers/superadmin-support-tickets.controller.ts';
import { SuperadminSupportTicketsService } from './tickets-services/superadmin-support-tickets.service.ts';

@Module({
  controllers: [SuperadminSupportTicketsController],
  providers: [SuperadminSupportTicketsService],
  exports: [SuperadminSupportTicketsService],
})
export class SupportTicketsModule {}
