// RESPONSIBILITY: Framework-free domain rules/models for integration-entitlements-plan-access (metadata).
// FLOW: services/repositories -> superadmin-integration-entitlements-plan-access-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

// Validate internal metadata only; never infer a provider ID from a key or grant access.
const uuid = (v:unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export interface PlanProviderMetadata { readonly planId:string; readonly providerId:string; readonly allowed:boolean; readonly revision:number; }
export function validatePlanProviderMetadata(planId:unknown, providerId:unknown, allowed:unknown, revision:unknown): PlanProviderMetadata {
  if (!uuid(planId) || !uuid(providerId)) throw new InternalServerErrorException('ENTITLEMENT_ID_INVALID');
  if (typeof allowed !== 'boolean') throw new InternalServerErrorException('ENTITLEMENT_ALLOWED_INVALID');
  if (typeof revision !== 'number' || !Number.isInteger(revision) || revision < 0 || revision > 2147483647) throw new InternalServerErrorException('ENTITLEMENT_REVISION_INVALID');
  return Object.freeze({planId,providerId,allowed,revision});
}
