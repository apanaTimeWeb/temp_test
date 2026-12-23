// RESPONSIBILITY: Maps PlanSnapshot persistence records to pure PricingPlanDomainRecord objects (Rule 89).
// FLOW: SuperadminPlansPricingCatalogHttpBoundary | SuperadminPlansPricingCatalogPlanListQueryService -> superadmin-plans-pricing-catalog-pricing-plan.mapper.ts -> mapped output

import type { PlanSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import type {
  PlanBackupPolicy,
  PlanSupportLevel,
  PlanTierType,
  PricingPlanDomainRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

/**
 * Maps a raw `PlanSnapshot` database projection to an immutable `PricingPlanDomainRecord`.
 * Intent: Enforce clean boundary between persistence rows and pure domain models (Rule 89).
 * Edge Cases: Preserves nullable optional pricing tiers and limits verbatim.
 * Side Effects: None.
 * AI Notes: Module-local mapper under Strict WET.
 * @param snapshot Validated persistence snapshot row.
 */
export function mapPlanSnapshotToDomain(snapshot: PlanSnapshot): PricingPlanDomainRecord {
  return Object.freeze({
    id: snapshot.id,
    name: snapshot.name,
    currency: snapshot.currency,
    monthlyMinor: snapshot.monthlyMinor,
    halfYearlyMinor: snapshot.halfYearlyMinor,
    yearlyMinor: snapshot.yearlyMinor,
    branchLimit: snapshot.branchLimit,
    memberLimit: snapshot.memberLimit,
    adminLimit: snapshot.adminLimit,
    staffLimit: snapshot.staffLimit,
    seatLimit: snapshot.seatLimit,
    lockerLimit: snapshot.lockerLimit,
    smsCredits: snapshot.smsCredits,
    whatsappCredits: snapshot.whatsappCredits,
    storageLimitBytes: snapshot.storageLimitBytes,
    apiAccess: snapshot.apiAccess,
    exportAccess: snapshot.exportAccess,
    advancedReports: snapshot.advancedReports,
    freeTrial: snapshot.freeTrial,
    trialDays: snapshot.trialDays,
    backupPolicy: snapshot.backupPolicy as PlanBackupPolicy | null,
    supportLevel: snapshot.supportLevel as PlanSupportLevel | null,
    tierType: snapshot.tierType as PlanTierType | null,
    isPopular: snapshot.isPopular,
    active: snapshot.active,
    revision: snapshot.revision,
  });
}
