// RESPONSIBILITY: Owner-local, authorized, freshness-checked candidate feature snapshot adapter; no live grant.
// FLOW: controller/service callers -> SuperadminFeaturesOverviewCandidateProvider -> FeatureSnapshotPort

import { InternalServerErrorException } from '@nestjs/common';

import {resolvePlanFeatureCandidate,type PlanFeatureSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-domain/superadmin-features-overview-plan-entitlement.domain.js';

export interface FlagQuery {libraryId:string;featureKey:string;branchRefId?:string}
export interface FeatureSnapshotPort {
  authorize(query:Readonly<FlagQuery>):Promise<boolean>;
  read(query:Readonly<FlagQuery>):Promise<{featureKey:string;observedAt:Date;snapshot:PlanFeatureSnapshot}|null>;
}
const nonblank=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
function dateCopy(value:Date):Date {
  if(!(value instanceof Date)) throw new InternalServerErrorException('INVALID_FEATURE_TIMESTAMP');
  const time=Date.prototype.getTime.call(value);
  if(!Number.isFinite(time)) throw new InternalServerErrorException('INVALID_FEATURE_TIMESTAMP');
  return new Date(time);
}
const optionalDate=(value:Date|null):Date|null=>value===null?null:dateCopy(value);
// Capture the exact fields to be evaluated; never authorize one getter result and evaluate another.
function captureSnapshot(input:PlanFeatureSnapshot):PlanFeatureSnapshot {
  const {libraryId,featureId,branchRefId,tenantActive,branchVerified,featureActive,platformDefault,tier,starterPlanAllowed,professionalPlanAllowed,enterprisePlanAllowed,overrides,subscription,plan,featureRevision,explicitEntitlements}=input;
  if(!nonblank(libraryId)||!nonblank(featureId)||(branchRefId!==null&&!nonblank(branchRefId))||!Array.isArray(overrides)||!Array.isArray(explicitEntitlements)) throw new InternalServerErrorException('INVALID_FEATURE_SNAPSHOT');
  const copiedOverrides=Array.from(overrides,o=>{
    const {libraryId,featureId,branchRefId,overrideStatus,expiresAt,deletedAt}=o;
    return {libraryId,featureId,branchRefId,overrideStatus,expiresAt:optionalDate(expiresAt),deletedAt:optionalDate(deletedAt)};
  });
  const {libraryId:subscriptionLibraryId,planId,status,startsAt,expiresAt,deletedAt:subscriptionDeletedAt}=subscription;
  const {id,active,revision,deletedAt:planDeletedAt}=plan;
  if(!nonblank(id)||!nonblank(planId)||!nonblank(subscriptionLibraryId)||explicitEntitlements.length!==1) throw new InternalServerErrorException('INVALID_FEATURE_SNAPSHOT');
  const {planId:entitlementPlanId,featureId:entitlementFeatureId,planRevision,featureRevision:entitlementFeatureRevision,allowed,deletedAt:entitlementDeletedAt}=explicitEntitlements[0];
  return {libraryId,featureId,branchRefId,tenantActive,branchVerified,featureActive,platformDefault,tier,starterPlanAllowed,professionalPlanAllowed,enterprisePlanAllowed,overrides:copiedOverrides,subscription:{libraryId:subscriptionLibraryId,planId,status,startsAt:dateCopy(startsAt),expiresAt:optionalDate(expiresAt),deletedAt:optionalDate(subscriptionDeletedAt)},plan:{id,active,revision,deletedAt:optionalDate(planDeletedAt)},featureRevision,explicitEntitlements:[{planId:entitlementPlanId,featureId:entitlementFeatureId,planRevision,featureRevision:entitlementFeatureRevision,allowed,deletedAt:optionalDate(entitlementDeletedAt)}]};
}
/**
 * superadmin-features-overview-candidate-provider.service implementation.
 */
export class SuperadminFeaturesOverviewCandidateProvider {
  constructor(private readonly port:FeatureSnapshotPort,private readonly clock:()=>Date,private readonly maxAgeMs:number) {}
  /**
   * @description Executes evaluate operation.
   * @returns Promise resolving to the operation result.
   */
  async evaluate(query:Readonly<FlagQuery>):Promise<boolean> {
    try {
      if(!query||typeof query!=='object') return false;
      const scope=Object.freeze({libraryId:query.libraryId,featureKey:query.featureKey,branchRefId:query.branchRefId});
      if(!nonblank(scope.libraryId)||!nonblank(scope.featureKey)||(scope.branchRefId!==undefined&&!nonblank(scope.branchRefId))||!Number.isSafeInteger(this.maxAgeMs)||this.maxAgeMs<0) return false;
      if(await this.port.authorize(scope)!==true) return false;
      const row=await this.port.read(scope);
      if(!row||typeof row!=='object') return false;
      const {featureKey,observedAt,snapshot:raw}=row;
      if(featureKey!==scope.featureKey) return false;
      const observed=dateCopy(observedAt),snapshot=captureSnapshot(raw),now=dateCopy(this.clock());
      if(snapshot.libraryId!==scope.libraryId||snapshot.branchRefId!==(scope.branchRefId??null)) return false;
      const age=now.getTime()-observed.getTime();
      if(!Number.isFinite(age)||age<0||age>this.maxAgeMs) return false;
      return resolvePlanFeatureCandidate(snapshot,now);
    } catch {return false;}
  }
}
