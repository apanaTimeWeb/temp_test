// RESPONSIBILITY: NestJS module wiring for superadmin-data-archival.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminDataArchivalModule -> controllers/providers

import { Module } from '@nestjs/common';

import { DataArchivalRetentionPolicyModule } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/data-archival-retention-policy.module.js';

@Module({
  imports: [DataArchivalRetentionPolicyModule],
  exports: [DataArchivalRetentionPolicyModule],
})
export class SuperadminDataArchivalModule {}
