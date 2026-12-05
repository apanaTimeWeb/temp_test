// RESPONSIBILITY: Rule 108 role-core forwarding adapter; no entity, business policy or authorization bypass.
import type {CoreFeatureFlagService,FeatureFlagQuery} from '../../core/feature-governance/core-feature-flag.service.ts';
export class SuperadminCoreFeatureFlagService {
  constructor(private readonly core?:Pick<CoreFeatureFlagService,'isEnabled'>) {}
  async isEnabled(query:Readonly<FeatureFlagQuery>):Promise<boolean> {
    if(!this.core||!query.libraryId||!query.featureKey||query.branchRefId==='') return false;
    try {return (await this.core.isEnabled(Object.freeze({...query})))===true;}catch{return false;}
  }
}
