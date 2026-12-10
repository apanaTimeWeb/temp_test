// RESPONSIBILITY: NestJS module wiring for superadmin-support.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminSupportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SupportTicketsModule } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/support-tickets.module.js';

@Module({
  imports: [SupportTicketsModule],
  exports: [SupportTicketsModule],
})
export class SuperadminSupportModule {}
