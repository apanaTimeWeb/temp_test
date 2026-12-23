// RESPONSIBILITY: Render authoritative plan metadata as Rule 117 Markdown without invented defaults.
// FLOW: SuperadminPlansPricingCatalogHttpBoundary | SuperadminPlansPricingCatalogPlanListQueryService -> superadmin-plans-pricing-catalog-rag.mapper.ts -> mapped output

import type { PricingPlanDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

function display(value: string | number | boolean | null): string {
  return value === null ? 'Not configured' : String(value);
}

/** Keep stored plan names on a single Markdown line; do not emit them as markup. */
function safeName(name: string): string {
  return name.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/[\\`*_{}\[\]()#+.!|<>]/g, '\\$&');
}

/** Render a page of authorized records, preserving null, zero, false, and exact minor units. */
export function mapPricingPlansToRagMarkdown(plans: readonly PricingPlanDomainRecord[]): string {
  if (plans.length === 0) return '# Pricing Catalog\n\nNo pricing plans matched the current query.';
  const lines: string[] = ['# Pricing Catalog Plans', ''];
  for (const p of plans) {
    const popular = p.isPopular ? ' (Popular)' : '';
    const state = p.active ? 'Active' : 'Inactive';
    lines.push(
      `## ${safeName(p.name)}${popular} [${display(p.tierType)}] — ${state}`,
      `- Currency: ${p.currency} | Monthly (minor): ${p.monthlyMinor} | Half-Yearly (minor): ${display(p.halfYearlyMinor)} | Annual (minor): ${display(p.yearlyMinor)}`,
      `- Limits: Branches=${display(p.branchLimit)}, Members=${display(p.memberLimit)}, Admins=${display(p.adminLimit)}, Staff=${display(p.staffLimit)}, Seats=${display(p.seatLimit)}, Lockers=${display(p.lockerLimit)}, Storage (bytes)=${display(p.storageLimitBytes)}`,
      `- Messaging credits: SMS=${display(p.smsCredits)}, WhatsApp=${display(p.whatsappCredits)}`,
      `- Entitlements: API=${display(p.apiAccess)}, Export=${display(p.exportAccess)}, AdvancedReports=${display(p.advancedReports)}, Backup=${display(p.backupPolicy)}, Support=${display(p.supportLevel)}`,
      `- Free trial: ${display(p.freeTrial)} | Trial days: ${display(p.trialDays)}`,
      '',
    );
  }
  return lines.join('\n').trim();
}
