// RESPONSIBILITY: Owner-local, authorized, freshness-checked candidate feature snapshot adapter; no live grant.
import {resolvePlanFeatureCandidate,type PlanFeatureSnapshot} from '../overview-domain/superadmin-features-overview-plan-entitlement.domain.ts';
export interface FlagQuery {libraryId:string;featureKey:string;branchRefId?:string}
export interface FeatureSnapshotPort {
  authorize(query:Readonly<FlagQuery>):Promise<boolean>;
  read(query:Readonly<FlagQuery>):Promise<{featureKey:string;observedAt:Date;snapshot:PlanFeatureSnapshot}|null>;
}
export class SuperadminFeaturesOverviewCandidateProvider {
  constructor(private readonly port:FeatureSnapshotPort,private readonly clock:()=>Date,private readonly maxAgeMs:number) {}
  async evaluate(query:Readonly<FlagQuery>):Promise<boolean> {
    const scope=Object.freeze({libraryId:query.libraryId,featureKey:query.featureKey,branchRefId:query.branchRefId});
    if(!scope.libraryId||!scope.featureKey||scope.branchRefId===''||!Number.isSafeInteger(this.maxAgeMs)||this.maxAgeMs<0) return false;
    try {
      if(await this.port.authorize(scope)!==true) return false;
      const row=await this.port.read(scope),now=this.clock();
      if(!row||row.featureKey!==scope.featureKey||row.snapshot.libraryId!==scope.libraryId||row.snapshot.branchRefId!==(scope.branchRefId??null)) return false;
      const age=now.getTime()-row.observedAt.getTime();
      if(!Number.isFinite(age)||age<0||age>this.maxAgeMs) return false;
      return resolvePlanFeatureCandidate(row.snapshot,now);
    } catch {return false;}
  }
}
