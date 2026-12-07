// RESPONSIBILITY: Maps PricingPlanDomainRecord collections to token-optimized RAG markdown (Rule 117).
// FLOW: QueryController (?format=rag) -> superadmin-plans-pricing-catalog-rag.mapper.ts -> sanitized Markdown string.

import type { PricingPlanDomainRecord } from '../pricing-catalog-types/superadmin-plans-pricing-catalog-types.ts';

/**
 * Renders pricing catalog plans into flattened, token-optimized Markdown for `?format=rag` queries.
 * Intent: Satisfy Rule 117 universal RAG projections without exposing raw JSON nesting or UUID noise.
 * Edge Cases: Returns a concise empty-state notice when no plans match.
 * Side Effects: None.
 * AI Notes: Only safe catalog fields are included; never includes internal tokens or secrets.
 * @param plans Domain plan records to summarize.
 */
export function mapPricingPlansToRagMarkdown(plans: readonly PricingPlanDomainRecord[]): string {
  if (plans.length === 0) {
    return '# Pricing Catalog\n\nNo active pricing plans matched the current filter.';
  }
  const lines: string[] = ['# Pricing Catalog Plans', ''];
  for (const p of plans) {
    const tier = p.tierType ?? 'Standard';
    const popular = p.isPopular ? ' (Popular)' : '';
    const state = p.active ? 'Active' : 'Inactive';
    lines.push(
      `## ${p.name}${popular} [${tier}] — ${state}`,
      `- Currency: ${p.currency} | Monthly (minor): ${p.monthlyMinor} | Half-Yearly (minor): ${p.halfYearlyMinor ?? 'auto'} | Annual (minor): ${p.yearlyMinor ?? 'auto'}`,
      `- Limits: Branches=${p.branchLimit ?? 'Unlimited'}, Members=${p.memberLimit}, Admins=${p.adminLimit ?? 'N/A'}, Staff=${p.staffLimit ?? 'N/A'}`,
      `- Entitlements: API=${String(p.apiAccess ?? false)}, Export=${String(p.exportAccess ?? false)}, AdvancedReports=${String(p.advancedReports ?? false)}, Backup=${p.backupPolicy ?? 'N/A'}, Support=${p.supportLevel ?? 'N/A'}`,
      '',
    );
  }
  return lines.join('\n').trim();
}
