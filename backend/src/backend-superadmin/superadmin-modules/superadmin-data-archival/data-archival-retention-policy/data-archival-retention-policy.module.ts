// RESPONSIBILITY: Superadmin module artifact for data-archival-retention-policy.module.ts.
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
