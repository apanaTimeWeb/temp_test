// RESPONSIBILITY: NestJS module wiring for superadmin-usage.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminUsageModule -> controllers/providers

import { Module } from '@nestjs/common';

import { UsageOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/usage-overview.module.js';
import { UsageQuotaRequestsModule } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/usage-quota-requests.module.js';

@Module({
  imports: [UsageQuotaRequestsModule, UsageOverviewModule],
  exports: [UsageQuotaRequestsModule, UsageOverviewModule],
})
export class SuperadminUsageModule {}
