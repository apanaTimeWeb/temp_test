// RESPONSIBILITY: NestJS module wiring for data-archival-retention-policy: registers its controllers, services, and repositories.
// FLOW: superadmin domain aggregator module -> DataArchivalRetentionPolicyModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminDataArchivalRetentionPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-controllers/superadmin-data-archival-retention-policy-command.controller.js';
import { SuperadminDataArchivalRetentionPolicyQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-controllers/superadmin-data-archival-retention-policy-query.controller.js';
import { SuperadminDataArchivalRetentionPolicyReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.js';
import { SuperadminDataArchivalRetentionPolicyWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-write.repository.js';
import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@Module({
  controllers: [
    SuperadminDataArchivalRetentionPolicyQueryController,
    SuperadminDataArchivalRetentionPolicyCommandController,
  ],
  providers: [
    SuperadminDataArchivalRetentionPolicyReadRepository,
    SuperadminDataArchivalRetentionPolicyWriteRepository,
    SuperadminDataArchivalRetentionPolicyService,
  ],
  exports: [SuperadminDataArchivalRetentionPolicyService],
})
export class DataArchivalRetentionPolicyModule {}
