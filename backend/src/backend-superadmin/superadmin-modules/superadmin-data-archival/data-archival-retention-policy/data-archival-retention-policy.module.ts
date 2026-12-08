import { Module } from '@nestjs/common';
import { SuperadminDataArchivalRetentionPolicyQueryController, SuperadminDataArchivalRetentionPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-controllers/superadmin-data-archival-retention-policy.controller.js';
import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@Module({
  controllers: [SuperadminDataArchivalRetentionPolicyQueryController, SuperadminDataArchivalRetentionPolicyCommandController],
  providers: [SuperadminDataArchivalRetentionPolicyService],
  exports: [SuperadminDataArchivalRetentionPolicyService],
})
export class DataArchivalRetentionPolicyModule {}
