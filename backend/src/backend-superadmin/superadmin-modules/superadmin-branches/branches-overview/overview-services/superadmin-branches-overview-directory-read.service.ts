// RESPONSIBILITY: Internal authorized tenant-directory orchestration. No controller or unverified host binding.
// FLOW: SuperadminBranchesOverviewContextAuthority | superadmin-branches-overview-read-composition.service.ts -> SuperadminBranchesOverviewDirectoryReadService -> BranchDirectoryAuthority | BranchTenantRegistry | BranchTenantReadLease

import { InternalServerErrorException } from '@nestjs/common';

import {isUuid,isDatabaseName,own,normalizeDirectoryFilter,type BranchDirectoryEntry} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-directory-read.domain.js';
import {SuperadminBranchesOverviewDirectoryReadRepository,type BranchReadQuery} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-directory-read.repository.js';

// Proposed narrow host ports. The registry port is structurally compatible with TenantRegistry.active.
export interface ActiveBranchTenant {readonly libraryId:string;readonly databaseIdentifier:string;readonly status:string;readonly revision:number;readonly schemaVersion:string|null;readonly attemptId:string;readonly verifiedAt:string|null;}
export interface BranchDirectoryAuthority {authorize(libraryId:string,operation:'READ_DIRECTORY'|'READ_DETAIL',branchId?:string):Promise<unknown>;}
export interface BranchTenantRegistry {active(libraryId:string):Promise<Readonly<ActiveBranchTenant>>;}
export interface BranchTenantReadLease {withReadTransaction<T>(tenant:Readonly<ActiveBranchTenant>,work:(source:BranchReadQuery)=>Promise<T>):Promise<T>;}
function snapshot(value:unknown,libraryId:string,masterDatabase:string):Readonly<ActiveBranchTenant> {
  const e='BRANCH.READ.REGISTRY_INVALID';
  const library=own(value,'libraryId',e),databaseIdentifier=own(value,'databaseIdentifier',e),status=own(value,'status',e),revision=own(value,'revision',e),schemaVersion=own(value,'schemaVersion',e),attemptId=own(value,'attemptId',e),verifiedAt=own(value,'verifiedAt',e);
  if(library!==libraryId||!isDatabaseName(databaseIdentifier)||databaseIdentifier===masterDatabase||status!=='ACTIVE'||typeof revision!=='number'||!Number.isInteger(revision)||revision<0||revision>2147483647||typeof schemaVersion!=='string'||!schemaVersion.trim()||!isUuid(attemptId)||typeof verifiedAt!=='string'||!Number.isFinite(Date.parse(verifiedAt)))throw new InternalServerErrorException(e);
  return Object.freeze({libraryId,databaseIdentifier,status,revision,schemaVersion,attemptId,verifiedAt});
}
/**
 * superadmin-branches-overview-directory-read.service implementation.
 */
export class SuperadminBranchesOverviewDirectoryReadService {
  constructor(private readonly authority:BranchDirectoryAuthority,private readonly registry:BranchTenantRegistry,private readonly lease:BranchTenantReadLease,private readonly masterDatabase:string,private readonly repository=new SuperadminBranchesOverviewDirectoryReadRepository()){}
  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(libraryId:unknown,input:unknown):Promise<readonly BranchDirectoryEntry[]> {
    if(!isUuid(libraryId)||!isDatabaseName(this.masterDatabase))throw new InternalServerErrorException('BRANCH.READ.BOUNDARY_INVALID');
    const filter=normalizeDirectoryFilter(input);
    const grant=await this.authority.authorize(libraryId,'READ_DIRECTORY'),e='BRANCH.READ.FORBIDDEN';
    if(!isUuid(own(grant,'actorId',e))||own(grant,'libraryId',e)!==libraryId)throw new InternalServerErrorException(e);
    const tenant=snapshot(await this.registry.active(libraryId),libraryId,this.masterDatabase);
    const result=await this.lease.withReadTransaction(tenant,source=>this.repository.list(source,{libraryId,databaseIdentifier:tenant.databaseIdentifier,masterDatabase:this.masterDatabase},filter));
    // Reject stale registry results if the binding changed while reading. Host must still enforce lease/revocation semantics.
    const current=snapshot(await this.registry.active(libraryId),libraryId,this.masterDatabase);
    if(Object.keys(tenant).some(k=>tenant[k as keyof ActiveBranchTenant]!==current[k as keyof ActiveBranchTenant]))throw new InternalServerErrorException('BRANCH.READ.REGISTRY_CHANGED');
    return result;
  }
  /**
   * @description Executes detail operation.
   * @returns Promise resolving to the operation result.
   */
  async detail(libraryId:unknown,branchId:unknown):Promise<BranchDirectoryEntry|null> {
    if(!isUuid(libraryId)||!isUuid(branchId)||!isDatabaseName(this.masterDatabase))throw new InternalServerErrorException('BRANCH.READ.BOUNDARY_INVALID');
    const grant=await this.authority.authorize(libraryId,'READ_DETAIL',branchId),e='BRANCH.READ.FORBIDDEN';
    if(!isUuid(own(grant,'actorId',e))||own(grant,'libraryId',e)!==libraryId||own(grant,'branchId',e)!==branchId)throw new InternalServerErrorException(e);
    const tenant=snapshot(await this.registry.active(libraryId),libraryId,this.masterDatabase);
    const result=await this.lease.withReadTransaction(tenant,source=>this.repository.detail(source,{libraryId,databaseIdentifier:tenant.databaseIdentifier,masterDatabase:this.masterDatabase},branchId));
    const current=snapshot(await this.registry.active(libraryId),libraryId,this.masterDatabase);
    if(Object.keys(tenant).some(k=>tenant[k as keyof ActiveBranchTenant]!==current[k as keyof ActiveBranchTenant]))throw new InternalServerErrorException('BRANCH.READ.REGISTRY_CHANGED');
    return result;
  }

}
