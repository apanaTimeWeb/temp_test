// RESPONSIBILITY: Exact integer validation; no quota entitlement mutation.
// FLOW: SuperadminUsageQuotaRequestsReviewPreparationService | superadmin-usage-quota-requests-review-preview.domain.ts -> superadmin-usage-quota-requests-candidate.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

const MAX = 9223372036854775807n;
export const quotaResources = ['BRANCH','ADMIN','STAFF','MEMBER','STORAGE','SMS','WHATSAPP','API'] as const;
export function quotaQuantity(value: unknown): bigint {
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,18})$/.test(value)) throw new InternalServerErrorException('INVALID_QUOTA_QUANTITY');
  const parsed = BigInt(value);
  if (parsed > MAX) throw new InternalServerErrorException('QUOTA_QUANTITY_OVERFLOW');
  return parsed;
}
export function validateQuotaCandidate(input: {resourceType: unknown; currentUsage: unknown; currentLimit: unknown; requestedLimit: unknown; unit: unknown; businessJustification: unknown}): void {
  if (!quotaResources.some(r => r === input.resourceType)) throw new InternalServerErrorException('INVALID_QUOTA_RESOURCE');
  quotaQuantity(input.currentUsage);
  const current = quotaQuantity(input.currentLimit);
  const requested = quotaQuantity(input.requestedLimit);
  if (requested <= current) throw new InternalServerErrorException('QUOTA_NOT_EXPANSION');
  for (const [value,max] of [[input.unit,32],[input.businessJustification,4000]] as const) {
    if (typeof value !== 'string' || !value.trim() || Array.from(value.trim()).length > max || value.includes('\u0000')) throw new InternalServerErrorException('INVALID_QUOTA_TEXT');
  }
}
