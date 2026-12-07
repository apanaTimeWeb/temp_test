import { Module } from '@nestjs/common';
import { UsageOverviewModule } from './usage-overview/usage-overview.module.ts';
import { UsageQuotaRequestsModule } from './usage-quota-requests/usage-quota-requests.module.ts';

@Module({
  imports: [UsageOverviewModule, UsageQuotaRequestsModule],
  exports: [UsageOverviewModule, UsageQuotaRequestsModule],
})
export class SuperadminUsageModule {}
