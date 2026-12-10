// RESPONSIBILITY: Shared Rule 108 evaluation plumbing; no feature business rules, grants, or environment toggles.
// FLOW: Validate canonical scope, copy only contract fields, delegate dynamically, deny on failure.
import {uuid} from '@/core/database/database-policy.js';
export interface FeatureFlagQuery {libraryId:string; featureKey:string; branchRefId?:string}
export interface FeatureFlagProvider {evaluate(query:Readonly<FeatureFlagQuery>):Promise<boolean>}
export function normalizeFeatureFlagQuery(input:unknown):Readonly<FeatureFlagQuery>|null {
  try {
    if(!input||typeof input!=='object'||!Object.hasOwn(input,'libraryId')||!Object.hasOwn(input,'featureKey'))return null;
    const q=input as Partial<FeatureFlagQuery>;
    const libraryId=q.libraryId,featureKey=q.featureKey,branchRefId=q.branchRefId;
    if(!uuid(libraryId)||libraryId!==libraryId.toLowerCase()||typeof featureKey!=='string'||!/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(featureKey))return null;
    if(branchRefId!==undefined&&(!Object.hasOwn(input,'branchRefId')||!uuid(branchRefId)||branchRefId!==branchRefId.toLowerCase()))return null;
    return Object.freeze(branchRefId===undefined?{libraryId,featureKey}:{libraryId,featureKey,branchRefId});
  } catch {return null;}
}
export class CoreFeatureFlagService {
  constructor(private readonly provider?:FeatureFlagProvider) {}
  async isEnabled(query:Readonly<FeatureFlagQuery>):Promise<boolean> {
    const scope=normalizeFeatureFlagQuery(query);
    if(!this.provider||!scope)return false;
    try{return (await this.provider.evaluate(scope))===true;}catch{return false;}
  }
}
