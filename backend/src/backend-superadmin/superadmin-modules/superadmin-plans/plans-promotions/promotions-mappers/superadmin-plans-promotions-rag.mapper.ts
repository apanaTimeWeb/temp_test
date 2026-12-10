// RESPONSIBILITY: Maps PromotionDomainRecord collections to token-optimized RAG markdown (Rule 117).
// FLOW: SuperadminPlansPromotionsHttpBoundary | SuperadminPlansPromotionsPromotionListQueryService -> superadmin-plans-promotions-rag.mapper.ts -> mapped output

import type { PromotionDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

/**
 * Renders promotion campaigns into flattened, token-optimized Markdown for `?format=rag` queries.
 * Intent: Satisfy Rule 117 universal RAG projections without exposing raw JSON nesting or UUID noise.
 * Edge Cases: Returns a concise empty-state notice when no promotions match.
 * Side Effects: None.
 * AI Notes: Only safe campaign fields are included; zero secrets or internal IDs.
 * @param promotions Domain promotion records to summarize.
 */
export function mapPromotionsToRagMarkdown(promotions: readonly PromotionDomainRecord[]): string {
  if (promotions.length === 0) {
    return '# Promotion Campaigns\n\nNo promotions matched the current filter.';
  }
  const lines: string[] = ['# SaaS Promotion Campaigns', ''];
  for (const promo of promotions) {
    const discountText =
      promo.discountKind === 'PERCENT'
        ? `${promo.discountPercent ?? 0}% off`
        : `${promo.discountAmountMinor ?? '0'} ${promo.currency ?? ''} flat (minor units)`;
    lines.push(
      `## ${promo.code} — ${promo.status}`,
      `- Discount: ${discountText}`,
      `- Usage: ${promo.usesCount} / ${promo.maxUses}`,
      `- Expires: ${promo.expiresAt ?? 'No expiry'}`,
      '',
    );
  }
  return lines.join('\n').trim();
}
