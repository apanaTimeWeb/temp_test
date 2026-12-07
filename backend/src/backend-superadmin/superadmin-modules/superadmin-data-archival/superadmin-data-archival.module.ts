import { Module } from '@nestjs/common';
import { DataArchivalRetentionPolicyModule } from './data-archival-retention-policy/data-archival-retention-policy.module.ts';

@Module({
  imports: [DataArchivalRetentionPolicyModule],
  exports: [DataArchivalRetentionPolicyModule],
})
export class SuperadminDataArchivalModule {}
