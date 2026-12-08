// RESPONSIBILITY: Standalone in-memory run & test harness for plans-pricing-catalog (Section 20).
// FLOW: Unit tests -> plans-pricing-catalog.harness.ts -> isolated actor & query/command doubles.

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/contracts/core-contracts.stub.js';
import { PLANS_PRICING_CATALOG_DETERMINISTIC_SEEDS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-tests/harness/plans-pricing-catalog.seed.js';
import { SuperadminPlansPricingCatalogAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-authorization.service.js';
import { SuperadminPlansPricingCatalogPlanListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-plan-list-query.service.js';
import type { PlanSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';

/**
 * Builds an isolated standalone test harness for `plans-pricing-catalog` without host monolith dependencies.
 */
export function createPlansPricingCatalogStandaloneHarness() {
  const actor: StandalonePlatformActorContext = Object.freeze({
    actorId: '99999999-9999-4999-8999-999999999901',
    sessionId: '88888888-8888-4888-8888-888888888801',
    requestId: '77777777-7777-4777-8777-777777777701',
    expiresAtMs: Date.now() + 60_000,
  });

  const snapshots: PlanSnapshot[] = PLANS_PRICING_CATALOG_DETERMINISTIC_SEEDS.map((s) => ({ ...s }));
  const authService = new SuperadminPlansPricingCatalogAuthorizationService();
  const listQueryService = new SuperadminPlansPricingCatalogPlanListQueryService(authService, {
    async listPage() {
      return Object.freeze({
        items: Object.freeze(snapshots),
        meta: {
          total: snapshots.length,
          page: 1,
          limit: 20,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    },
  });

  return Object.freeze({ actor, snapshots, authService, listQueryService });
}
