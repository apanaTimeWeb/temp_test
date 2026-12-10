// RESPONSIBILITY: NestJS module wiring for data-archival-retention-policy: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> DataArchivalRetentionPolicyModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminDataArchivalRetentionPolicyQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-controllers/superadmin-data-archival-retention-policy-query.controller.js';
import { SuperadminDataArchivalRetentionPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-controllers/superadmin-data-archival-retention-policy-command.controller.js';
import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@Module({
  controllers: [SuperadminDataArchivalRetentionPolicyQueryController, SuperadminDataArchivalRetentionPolicyCommandController],
  providers: [SuperadminDataArchivalRetentionPolicyService],
  exports: [SuperadminDataArchivalRetentionPolicyService],
})
export class DataArchivalRetentionPolicyModule {}
