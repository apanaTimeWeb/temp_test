// RESPONSIBILITY: Shared Rule 108 evaluation plumbing; no feature business rules, grants, or environment toggles.
export interface FeatureFlagQuery {libraryId:string; featureKey:string; branchRefId?:string}
export interface FeatureFlagProvider {evaluate(query:Readonly<FeatureFlagQuery>):Promise<boolean>}
export class CoreFeatureFlagService {
  constructor(private readonly provider?:FeatureFlagProvider) {}
  async isEnabled(query:Readonly<FeatureFlagQuery>):Promise<boolean> {
    if (!this.provider || !query.libraryId || !query.featureKey || query.branchRefId === '') return false;
    try {return (await this.provider.evaluate(Object.freeze({...query}))) === true;} catch {return false;}
  }
}
