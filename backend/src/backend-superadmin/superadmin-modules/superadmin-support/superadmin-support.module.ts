// RESPONSIBILITY: Superadmin module artifact for superadmin-support.module.ts.
import { Module } from '@nestjs/common';
import { SupportTicketsModule } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/support-tickets.module.js';

@Module({
  imports: [SupportTicketsModule],
  exports: [SupportTicketsModule],
})
export class SuperadminSupportModule {}
