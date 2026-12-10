// RESPONSIBILITY: Evaluate a plan-specific candidate snapshot; never issue a permission or grant.
// FLOW: SuperadminFeaturesOverviewCandidateProvider | SuperadminFeaturesOverviewSnapshotReadRepository -> superadmin-features-overview-plan-entitlement.domain.ts

import {resolveWithEntitlement,type CandidateFeatureSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-candidate-policy.domain.js';

export interface PlanEntitlementRow {
  planId:string; featureId:string; planRevision:number; featureRevision:number;
  allowed:boolean; deletedAt:Date|null;
}
export interface PlanFeatureSnapshot extends CandidateFeatureSnapshot {
  subscription:{libraryId:string; planId:string; status:string; startsAt:Date; expiresAt:Date|null; deletedAt:Date|null};
  plan:{id:string; active:boolean; revision:number; deletedAt:Date|null};
  featureRevision:number;
  explicitEntitlements:readonly PlanEntitlementRow[];
}
const revision=(v:number)=>Number.isSafeInteger(v)&&v>=0&&v<=2147483647;
export function resolvePlanFeatureCandidate(s:PlanFeatureSnapshot, now:Date):boolean {
  const sub=s.subscription, plan=s.plan, time=now.getTime();
  if (!Number.isFinite(time)||!plan.id||sub.libraryId!==s.libraryId||sub.planId!==plan.id||sub.deletedAt!==null||
      (sub.status!=='ACTIVE'&&sub.status!=='TRIAL')||!Number.isFinite(sub.startsAt.getTime())||sub.startsAt.getTime()>time||
      (sub.expiresAt!==null&&(!Number.isFinite(sub.expiresAt.getTime())||sub.expiresAt.getTime()<=time))||
      plan.active!==true||plan.deletedAt!==null||!revision(plan.revision)||!revision(s.featureRevision)) return false;
  // Explicit mode only: no implicit fallback to a tier, no mixed authority.
  if (s.explicitEntitlements.length!==1) return false;
  const row=s.explicitEntitlements[0];
  if (row.planId!==plan.id||row.featureId!==s.featureId||row.deletedAt!==null||row.planRevision!==plan.revision||
      row.featureRevision!==s.featureRevision||typeof row.allowed!=='boolean') return false;
  // The host must separately authorize override actors and RBAC before a live provider binds this policy.
  return resolveWithEntitlement(s,now,row.allowed);
}
