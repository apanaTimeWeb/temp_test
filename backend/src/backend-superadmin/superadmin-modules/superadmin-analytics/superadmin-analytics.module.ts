import { Module } from '@nestjs/common';
import { AnalyticsBillingReportsModule } from './analytics-billing-reports/analytics-billing-reports.module.ts';
import { AnalyticsPlatformReportsModule } from './analytics-platform-reports/analytics-platform-reports.module.ts';
import { AnalyticsSecurityReportsModule } from './analytics-security-reports/analytics-security-reports.module.ts';
import { AnalyticsUsageReportsModule } from './analytics-usage-reports/analytics-usage-reports.module.ts';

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
