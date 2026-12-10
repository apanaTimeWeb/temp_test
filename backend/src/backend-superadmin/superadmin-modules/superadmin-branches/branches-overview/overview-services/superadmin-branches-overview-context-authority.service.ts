// RESPONSIBILITY: Branch-specific read authorization derived from trusted tenant request context, not HTTP claims.
// FLOW: superadmin-branches-overview-read-composition.service.ts -> SuperadminBranchesOverviewContextAuthority -> ReadContext | BranchReadPermissionPort

import { InternalServerErrorException } from '@nestjs/common';

import {isUuid} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-directory-read.domain.js';

import type {ReadContext,ReadScope} from '@/core/database/tenant-read-transaction.js';
import type {BranchDirectoryAuthority} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-directory-read.service.js';

export interface BranchReadPermissionPort {authorize(scope:Readonly<ReadScope>,operation:'READ_DIRECTORY'|'READ_DETAIL',branchId?:string):Promise<boolean>}
/**
 * superadmin-branches-overview-context-authority.service implementation.
 */
export class SuperadminBranchesOverviewContextAuthority implements BranchDirectoryAuthority {
  constructor(private readonly context:ReadContext,private readonly permissions:BranchReadPermissionPort){}
  /**
   * @description Executes authorize operation.
   * @returns Promise resolving to the operation result.
   */
  async authorize(libraryId:string,operation:'READ_DIRECTORY'|'READ_DETAIL',branchId?:string):Promise<unknown>{
    const scope=this.context.current();
    const deny=()=>{throw new InternalServerErrorException('BRANCH.READ.FORBIDDEN');};
    if(!isUuid(libraryId)||scope.libraryId!==libraryId||!isUuid(scope.subject)||scope.expiresAtMs<=Date.now())deny();
    if(operation==='READ_DIRECTORY'){if(branchId!==undefined||scope.branchId!==undefined)deny();}
    else if(operation==='READ_DETAIL'){if(!isUuid(branchId)||(scope.branchId!==undefined&&scope.branchId!==branchId))deny();}
    else deny();
    if(await this.permissions.authorize(scope,operation,branchId)!==true)deny();
    if(this.context.current()!==scope||scope.expiresAtMs<=Date.now())deny();
    return Object.freeze({actorId:scope.subject,libraryId,...(operation==='READ_DETAIL'?{branchId}:{})});
  }
}
