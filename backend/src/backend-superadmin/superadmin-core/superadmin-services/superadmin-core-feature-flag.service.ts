// RESPONSIBILITY: Rule 108 role-core forwarding adapter; no entity, business policy or authorization bypass.
// FLOW: controller/service callers -> SuperadminCoreFeatureFlagService -> CoreFeatureFlagService

import {normalizeFeatureFlagQuery,type CoreFeatureFlagService,type FeatureFlagQuery} from '@/core/feature-governance/core-feature-flag.service.js';

/**
 * superadmin-core-feature-flag.service implementation.
 */
export class SuperadminCoreFeatureFlagService {
  constructor(private readonly core?:Pick<CoreFeatureFlagService,'isEnabled'>) {}
  /**
   * @description Executes isEnabled operation.
   * @returns Promise resolving to the operation result.
   */
  async isEnabled(query:Readonly<FeatureFlagQuery>):Promise<boolean> {
    const scope=normalizeFeatureFlagQuery(query);
    if(!this.core||!scope)return false;
    try{return (await this.core.isEnabled(scope))===true;}catch{return false;}
  }
}
