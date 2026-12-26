// RESPONSIBILITY: Global NestJS core module exporting entitlement and quota governance services/guards for all portals (zero business logic).
// FLOW: AppModule -> CoreFeatureGovernanceModule -> superadmin-features, admin, manager

import { Global, Module } from '@nestjs/common';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { CorePlanCapabilityService } from '@/core/feature-governance/core-plan-capability.service.js';
import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

@Global()
@Module({
  providers: [CoreFeatureEntitlementService, CoreFeatureEntitlementGuard, CoreQuotaPolicyService, CorePlanCapabilityService, CorePlanCapabilityGuard],
  exports: [CoreFeatureEntitlementService, CoreFeatureEntitlementGuard, CoreQuotaPolicyService, CorePlanCapabilityService, CorePlanCapabilityGuard],
})
export class CoreFeatureGovernanceModule {}
