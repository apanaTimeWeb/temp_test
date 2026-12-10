// RESPONSIBILITY: NestJS module wiring for superadmin-communication.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminCommunicationModule -> controllers/providers

import { Module } from '@nestjs/common';

import { CommunicationNoticesModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/communication-notices.module.js';

@Module({
  imports: [CommunicationNoticesModule],
  exports: [CommunicationNoticesModule],
})
export class SuperadminCommunicationModule {}
