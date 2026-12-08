// RESPONSIBILITY: Pure business domain model for SaaS pricing plans (Rule 89).
// FLOW: Services/Mappers -> superadmin-plans-pricing-catalog-pricing-plan.domain.ts -> invariant-checked domain values.

import type { PricingPlanDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

/**
 * Pure domain aggregate wrapper for a SaaS pricing catalog plan.
 * Intent: Encapsulate plan business invariants separately from TypeORM persistence entities.
 * Edge Cases: Computes fallback half-yearly (6x * 0.9) and annual (10x) integer minor quotes when unset.
 * Side Effects: None.
 * AI Notes: Zero ORM or HTTP framework imports allowed here (Rule 89).
 */
export class SuperadminPlansPricingCatalogPricingPlanDomain {
  readonly record: PricingPlanDomainRecord;

  constructor(record: PricingPlanDomainRecord) {
    this.record = Object.freeze({ ...record });
  }

  /**
   * Resolves the effective integer minor-unit price for the requested billing cycle.
   * @param cycle Selected billing cycle (`monthly` | `half_yearly` | `annual`).
   */
  resolveCycleMinorAmount(cycle: 'monthly' | 'half_yearly' | 'annual'): string {
    const monthly = BigInt(this.record.monthlyMinor);
    if (cycle === 'half_yearly') {
      if (this.record.halfYearlyMinor !== null) return this.record.halfYearlyMinor;
      return ((monthly * 6n * 9n) / 10n).toString();
    }
    if (cycle === 'annual') {
      if (this.record.yearlyMinor !== null) return this.record.yearlyMinor;
      return (monthly * 10n).toString();
    }
    return this.record.monthlyMinor;
  }

  /**
   * Returns true when the plan is active and eligible for new tenant onboarding.
   */
  isSelectableForOnboarding(): boolean {
    return this.record.active === true;
  }
}
