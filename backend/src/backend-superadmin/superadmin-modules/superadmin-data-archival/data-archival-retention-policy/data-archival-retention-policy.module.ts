import { Module } from '@nestjs/common';
import { SuperadminDataArchivalRetentionPolicyController } from './retention-policy-controllers/superadmin-data-archival-retention-policy.controller.ts';
import { SuperadminDataArchivalRetentionPolicyService } from './retention-policy-services/superadmin-data-archival-retention-policy.service.ts';

@Module({
  controllers: [SuperadminDataArchivalRetentionPolicyController],
  providers: [SuperadminDataArchivalRetentionPolicyService],
  exports: [SuperadminDataArchivalRetentionPolicyService],
})
export class DataArchivalRetentionPolicyModule {}
