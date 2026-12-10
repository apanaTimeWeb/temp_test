// RESPONSIBILITY: Superadmin module artifact for superadmin-features.module.ts.
import { Module } from '@nestjs/common';
import { FeaturesOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/features-overview.module.js';
import { FeaturesTenantOverridesModule } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/features-tenant-overrides.module.js';

@Module({
  imports: [FeaturesOverviewModule, FeaturesTenantOverridesModule],
  exports: [FeaturesOverviewModule, FeaturesTenantOverridesModule],
})
export class SuperadminFeaturesModule {}
