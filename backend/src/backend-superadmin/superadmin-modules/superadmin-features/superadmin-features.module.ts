import { Module } from '@nestjs/common';
import { FeaturesOverviewModule } from './features-overview/features-overview.module.ts';
import { FeaturesTenantOverridesModule } from './features-tenant-overrides/features-tenant-overrides.module.ts';

@Module({
  imports: [FeaturesOverviewModule, FeaturesTenantOverridesModule],
  exports: [FeaturesOverviewModule, FeaturesTenantOverridesModule],
})
export class SuperadminFeaturesModule {}
