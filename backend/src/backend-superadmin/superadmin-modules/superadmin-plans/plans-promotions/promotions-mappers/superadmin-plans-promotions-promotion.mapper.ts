// RESPONSIBILITY: Maps PromotionSnapshot persistence records to pure PromotionDomainRecord objects (Rule 89).
// FLOW: SuperadminPlansPromotionsHttpBoundary | SuperadminPlansPromotionsPromotionListQueryService -> superadmin-plans-promotions-promotion.mapper.ts -> mapped output

import type { PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import type {
  PromotionCampaignStatus,
  PromotionDiscountKind,
  PromotionDomainRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

/**
 * Maps a raw `PromotionSnapshot` database row into an immutable `PromotionDomainRecord`.
 * Intent: Derive canonical campaign `status` (`Active` | `Expired`) cleanly at domain boundary.
 * Edge Cases: Derives `Expired` if `active === false`, `expiresAt <= now`, or `usesCount >= maxUses`.
 * Side Effects: None.
 * AI Notes: Module-local mapper under Strict WET.
 * @param snapshot Validated promotion persistence snapshot.
 * @param usesCount Current redemption count from redemptions aggregate (defaults to 0).
 * @param now Reference UTC instant for expiry status derivation.
 */
export function mapPromotionSnapshotToDomain(
  snapshot: PromotionSnapshot,
  usesCount: number = 0,
  now: Date = new Date(),
): PromotionDomainRecord {
  const expiredByDate = snapshot.expiresAt !== null && new Date(snapshot.expiresAt).getTime() <= now.getTime();
  const maxUses = snapshot.maxUses ?? 0;
  const discountPercent = snapshot.discountPercent !== null ? Number(snapshot.discountPercent) : null;
  const status: PromotionCampaignStatus =
    snapshot.active && !expiredByDate && (snapshot.maxUses === null || usesCount < maxUses) ? 'Active' : 'Expired';

  return Object.freeze({
    id: snapshot.id,
    code: snapshot.code,
    description: snapshot.description,
    active: snapshot.active,
    discountKind: snapshot.discountKind as PromotionDiscountKind,
    discountAmountMinor: snapshot.discountAmountMinor,
    currency: snapshot.currency,
    discountPercent,
    expiresAt: snapshot.expiresAt,
    maxUses,
    usesCount,
    status,
    revision: snapshot.revision,
  });
}
