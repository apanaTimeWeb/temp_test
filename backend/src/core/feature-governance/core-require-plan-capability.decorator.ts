// RESPONSIBILITY: Metadata decorator declaring the SaaS plan capability required by a route or controller.
// FLOW: Controller -> @RequirePlanCapability('exportAccess') -> CorePlanCapabilityGuard

import { SetMetadata } from '@nestjs/common';

import type { PlanCapabilityKey } from '@/core/feature-governance/core-plan-capability.service.js';

export const REQUIRE_PLAN_CAPABILITY_METADATA_KEY = 'core:requirePlanCapability';

export const RequirePlanCapability = (capability: PlanCapabilityKey): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRE_PLAN_CAPABILITY_METADATA_KEY, capability);
