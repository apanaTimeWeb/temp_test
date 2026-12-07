// RESPONSIBILITY: Standalone in-memory run & test harness for plans-promotions (Section 20).
// FLOW: Unit tests -> plans-promotions.harness.ts -> isolated actor & query/command doubles.

import type { StandalonePlatformActorContext } from '../../contracts/core-contracts.stub.ts';
import { PLANS_PROMOTIONS_DETERMINISTIC_SEEDS } from './plans-promotions.seed.ts';
import { SuperadminPlansPromotionsAuthorizationService } from '../../promotions-services/superadmin-plans-promotions-authorization.service.ts';
import { SuperadminPlansPromotionsPromotionListQueryService } from '../../promotions-services/superadmin-plans-promotions-promotion-list-query.service.ts';
import type { PromotionSnapshot } from '../../promotions-domain/superadmin-plans-promotions-snapshot.domain.ts';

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
