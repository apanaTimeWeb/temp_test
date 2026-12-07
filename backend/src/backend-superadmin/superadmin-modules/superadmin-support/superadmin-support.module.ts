import { Module } from '@nestjs/common';
import { SupportTicketsModule } from './support-tickets/support-tickets.module.ts';

@Module({
  imports: [SupportTicketsModule],
  exports: [SupportTicketsModule],
})
export class SuperadminSupportModule {}
