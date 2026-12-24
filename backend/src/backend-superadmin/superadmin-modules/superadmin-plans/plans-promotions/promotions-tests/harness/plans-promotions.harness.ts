// RESPONSIBILITY: Standalone in-memory run & test harness for plans-promotions (Section 20).
// FLOW: unit tests -> plans-promotions.harness.ts -> seeded in-memory state

import { PLANS_PROMOTIONS_DETERMINISTIC_SEEDS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-tests/harness/plans-promotions.seed.js';
import { SuperadminPlansPromotionsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-authorization.service.js';
import { SuperadminPlansPromotionsPromotionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-promotion-list-query.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/contracts/core-contracts.stub.js';
import type { PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

/**
 * Builds an isolated standalone test harness for `plans-promotions` without host monolith dependencies.
 */
export function createPlansPromotionsStandaloneHarness() {
  const actor: StandalonePlatformActorContext = Object.freeze({
    actorId: '99999999-9999-4999-8999-999999999902',
    sessionId: '88888888-8888-4888-8888-888888888802',
    requestId: '77777777-7777-4777-8777-777777777702',
    expiresAtMs: Date.now() + 60_000,
  });

  const snapshots: PromotionSnapshot[] = PLANS_PROMOTIONS_DETERMINISTIC_SEEDS.map((s) => ({
    id: s.id,
    code: s.code,
    description: s.description,
    active: s.active,
    discountKind: s.discountKind,
    discountAmountMinor: s.discountAmountMinor,
    currency: s.currency,
    discountPercent: s.discountPercent !== null ? String(s.discountPercent) : null,
    expiresAt: s.expiresAt,
    maxUses: s.maxUses,
    applicablePlanIds: null,
    revision: s.revision,
  }));

  const authService = new SuperadminPlansPromotionsAuthorizationService();
  const listQueryService = new SuperadminPlansPromotionsPromotionListQueryService(authService, {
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
