// RESPONSIBILITY: NestJS module wiring for superadmin-analytics.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminAnalyticsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AnalyticsBillingReportsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/analytics-billing-reports.module.js';
import { AnalyticsPlatformReportsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/analytics-platform-reports.module.js';
import { AnalyticsSecurityReportsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/analytics-security-reports.module.js';
import { AnalyticsUsageReportsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/analytics-usage-reports.module.js';

@Module({
  imports: [
    AnalyticsPlatformReportsModule,
    AnalyticsBillingReportsModule,
    AnalyticsSecurityReportsModule,
    AnalyticsUsageReportsModule,
  ],
  exports: [
    AnalyticsPlatformReportsModule,
    AnalyticsBillingReportsModule,
    AnalyticsSecurityReportsModule,
    AnalyticsUsageReportsModule,
  ],
})
export class SuperadminAnalyticsModule {}
