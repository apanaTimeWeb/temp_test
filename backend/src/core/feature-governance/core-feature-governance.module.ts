// RESPONSIBILITY: Global NestJS core module exporting CoreFeatureEntitlementService and CoreFeatureEntitlementGuard for all portals (zero business logic).
// FLOW: AppModule -> CoreFeatureGovernanceModule -> superadmin-features, admin, manager

import { Global, Module } from '@nestjs/common';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

@Global()
@Module({
  providers: [CoreFeatureEntitlementService, CoreFeatureEntitlementGuard],
  exports: [CoreFeatureEntitlementService, CoreFeatureEntitlementGuard],
})
export class CoreFeatureGovernanceModule {}
