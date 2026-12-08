// RESPONSIBILITY: Pure business domain model for promotion campaigns (Rule 89).
// FLOW: Services/Mappers -> superadmin-plans-promotions-promotion.domain.ts -> lifecycle & discount evaluation.

import type { PromotionCampaignStatus, PromotionDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

/**
 * Pure domain aggregate wrapper for a SaaS promotion campaign.
 * Intent: Encapsulate promotion status derivation and redemption eligibility checks.
 * Edge Cases: Treats expired `expiresAt` or exhausted `usesCount >= maxUses` as `Expired` / ineligible.
 * Side Effects: None.
 * AI Notes: Zero ORM or HTTP framework imports allowed here (Rule 89).
 */
export class SuperadminPlansPromotionsPromotionDomain {
  readonly record: PromotionDomainRecord;

  constructor(record: PromotionDomainRecord) {
    this.record = Object.freeze({ ...record });
  }

  /**
   * Derives canonical UI status (`Active` | `Expired`) against the supplied UTC timestamp.
   * @param now Evaluation instant in UTC.
   */
  deriveStatus(now: Date = new Date()): PromotionCampaignStatus {
    if (!this.record.active) return 'Expired';
    if (this.record.expiresAt !== null && new Date(this.record.expiresAt).getTime() <= now.getTime()) {
      return 'Expired';
    }
    if (this.record.usesCount >= this.record.maxUses) return 'Expired';
    return 'Active';
  }

  /**
   * Checks whether the promotion can still be redeemed at the given timestamp.
   */
  isRedeemableAt(now: Date = new Date()): boolean {
    return this.deriveStatus(now) === 'Active';
  }
}
