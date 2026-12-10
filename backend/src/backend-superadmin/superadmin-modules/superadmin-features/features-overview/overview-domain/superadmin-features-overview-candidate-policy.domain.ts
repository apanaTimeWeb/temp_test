// RESPONSIBILITY: Owner-local feature-governance candidate policy; not an RBAC permission check.
// FLOW: SuperadminFeaturesOverviewSnapshotReadRepository | superadmin-features-overview-plan-entitlement.domain.ts -> superadmin-features-overview-candidate-policy.domain.ts

export type CandidateOverride = {libraryId:string; featureId:string; branchRefId:string|null; overrideStatus:string; expiresAt:Date|null; deletedAt:Date|null};
export interface CandidateFeatureSnapshot {
  libraryId:string; featureId:string; branchRefId:string|null; tenantActive:boolean; branchVerified:boolean;
  featureActive:boolean; platformDefault:boolean; tier:string;
  starterPlanAllowed:boolean; professionalPlanAllowed:boolean; enterprisePlanAllowed:boolean;
  overrides:readonly CandidateOverride[];
}
export function resolveCandidateFeature(s:CandidateFeatureSnapshot, now:Date):boolean {
  const entitlement = s.tier === 'STARTER' ? s.starterPlanAllowed :
    s.tier === 'PROFESSIONAL' ? s.professionalPlanAllowed :
    s.tier === 'ENTERPRISE' ? s.enterprisePlanAllowed : null;
  return typeof entitlement === 'boolean' && resolveWithEntitlement(s,now,entitlement);
}
export function resolveWithEntitlement(s:CandidateFeatureSnapshot, now:Date, entitlement:boolean):boolean {
  if (!s.libraryId || !s.featureId || s.tenantActive !== true || s.featureActive !== true || s.platformDefault !== true ||
      (s.branchRefId !== null && (!s.branchRefId || s.branchVerified !== true)) || !Number.isFinite(now.getTime()) || typeof entitlement !== 'boolean') return false;
  let tenant:CandidateOverride|undefined, branch:CandidateOverride|undefined;
  for (const o of s.overrides) {
    // Scope mismatch in a supposedly scoped authoritative snapshot fails closed.
    if (o.libraryId !== s.libraryId || o.featureId !== s.featureId ||
      (o.branchRefId !== null && o.branchRefId !== s.branchRefId)) return false;
    if (o.deletedAt !== null) continue;
    if (o.expiresAt !== null) {
      if (!Number.isFinite(o.expiresAt.getTime())) return false;
      if (o.expiresAt.getTime() <= now.getTime()) continue;
    }
    if (o.overrideStatus !== 'Force_Enabled' && o.overrideStatus !== 'Force_Disabled') return false;
    if (o.branchRefId === null) {if (tenant) return false; tenant=o;}
    else {if (branch) return false; branch=o;}
  }
  const chosen=branch ?? tenant;
  return chosen ? chosen.overrideStatus === 'Force_Enabled' : entitlement;
}
