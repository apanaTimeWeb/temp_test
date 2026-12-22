// RESPONSIBILITY: Declarative metadata decorator binding a NestJS controller/handler to a canonical portal feature moduleId.
// FLOW: Controller @RequireFeature('admin:lockers-matrix') -> CoreFeatureEntitlementGuard -> CoreFeatureEntitlementService

import { SetMetadata } from '@nestjs/common';

import { getCatalogEntry } from '@/core/feature-governance/core-feature-entitlement.catalog.js';

export const REQUIRE_FEATURE_METADATA_KEY = 'libraryos:require_feature';

export function RequireFeature(moduleId: string): MethodDecorator & ClassDecorator {
  const normalized = moduleId.trim();
  if (!getCatalogEntry(normalized)) {
    throw new Error(`FEATURE.CATALOG.UNKNOWN_MODULE:${normalized}`);
  }
  return SetMetadata(REQUIRE_FEATURE_METADATA_KEY, normalized);
}
