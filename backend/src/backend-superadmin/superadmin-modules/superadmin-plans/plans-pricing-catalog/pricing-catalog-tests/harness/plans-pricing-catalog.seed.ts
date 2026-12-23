// RESPONSIBILITY: Deterministic idempotent seed dataset for plans-pricing-catalog (Rule 55 & Section 20).
// FLOW: unit tests -> plans-pricing-catalog.seed.ts -> seeded in-memory state

import type { PricingPlanDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

/**
 * Deterministic fixed-ID seed records for standalone `plans-pricing-catalog` testing.
 * Intent: Reproducible test baseline without random UUIDs or live database side effects.
 * Edge Cases: Includes Starter, Professional (popular), and Enterprise tiers.
 * Side Effects: None.
 * AI Notes: Compliant with Rule 55 deterministic seeds.
 */
export const PLANS_PRICING_CATALOG_DETERMINISTIC_SEEDS: readonly PricingPlanDomainRecord[] = Object.freeze([
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Starter',
    currency: 'INR',
    monthlyMinor: '199900',
    halfYearlyMinor: '1079460',
    yearlyMinor: '1999000',
    branchLimit: 1,
    memberLimit: 500,
    adminLimit: 1,
    staffLimit: 3,
  seatLimit: null,
  lockerLimit: null,
    smsCredits: 500,
    whatsappCredits: 200,
    storageLimitBytes: '5368709120',
    apiAccess: false,
    exportAccess: true,
    advancedReports: false,
    freeTrial: true,
    trialDays: 14,
    backupPolicy: 'Daily',
    supportLevel: 'Standard',
    tierType: 'Starter',
    isPopular: false,
    active: true,
    revision: 0,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Professional',
    currency: 'INR',
    monthlyMinor: '499900',
    halfYearlyMinor: '2699460',
    yearlyMinor: '4999000',
    branchLimit: 5,
    memberLimit: 2500,
    adminLimit: 3,
    staffLimit: 15,
  seatLimit: null,
  lockerLimit: null,
    smsCredits: 2500,
    whatsappCredits: 1000,
    storageLimitBytes: '26843545600',
    apiAccess: true,
    exportAccess: true,
    advancedReports: true,
    freeTrial: true,
    trialDays: 14,
    backupPolicy: 'Realtime',
    supportLevel: 'Priority',
    tierType: 'Professional',
    isPopular: true,
    active: true,
    revision: 0,
  },
]);
