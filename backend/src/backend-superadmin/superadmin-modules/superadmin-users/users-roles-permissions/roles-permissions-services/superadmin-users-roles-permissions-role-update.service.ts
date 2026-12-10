// RESPONSIBILITY: Compose authorized role-description changes; no role privilege or scope mutation.
// FLOW: controller/service callers -> SuperadminUsersRoleUpdateService -> CoreAuthorizationRoleDescriptionWriteRepository | VerifiedPlatformIdentityPort | CorePlatformCommandPolicyService | CoreIdempotencyTransactionRepository | RetryLeasePort | CoreAuditAppendRepository | RoleDescriptionEventPort

// Conditional candidate. An approved role-update event contract must be bound before any write.

import {isIP} from 'node:net';

import {invariant,uuid} from '@/core/database/database-policy.js';
import {CoreAuthorizationRoleDescriptionWriteRepository,snapshotRoleDescription} from '@/core/authorization/repositories/core-authorization-role-description-write.repository.js';
import {prepareIdempotentCommand} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import {withIdempotencyLease,type RetryLeasePort} from '@/core/idempotency/services/core-idempotency-command.service.js';

import type {CorePlatformCommandPolicyService,VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import type {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';
import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';

// Proposed owner integration port only, not a verified event binding.
export interface RoleDescriptionEventPort {append(tx:PermissionTransaction,roleId:string,revision:number,requestId:string):Promise<void>}
/**
 * superadmin-users-roles-permissions-role-update.service implementation.
 */
export class SuperadminUsersRoleUpdateService {
 constructor(private readonly owner:CoreAuthorizationRoleDescriptionWriteRepository,private readonly identity:VerifiedPlatformIdentityPort,private readonly policy:CorePlatformCommandPolicyService,private readonly retry:CoreIdempotencyTransactionRepository,private readonly leases:RetryLeasePort,private readonly audit:CoreAuditAppendRepository,private readonly permission:string,private readonly report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void,private readonly event?:RoleDescriptionEventPort){}
 async replaceDescription(request:{token:string;requestId:string;ipAddress:string|null},id:string,expected:number,key:string,input:unknown){
  const event=this.event;invariant(event&&typeof event.append==='function','AUTH.ROLE_DESCRIPTION.EVENT_CONTRACT_MISSING');
  const {token,requestId,ipAddress}=request;
  invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&uuid(id)&&Number.isInteger(expected)&&expected>=0&&expected<2147483647&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'AUTH.ROLE_DESCRIPTION.INVALID');
  const target=id.toLowerCase(),description=snapshotRoleDescription(input);
  const v=await this.identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
  invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'AUTH.ROLE_DESCRIPTION.FORBIDDEN');
  const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'users.role.description.replace',key},{id:target,expected,description});
  const auth=async(tx:PermissionTransaction)=>{const grant=await this.policy.authorize(tx,token,this.permission,true);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'AUTH.ROLE_DESCRIPTION.FORBIDDEN');return grant;};
  return (await withIdempotencyLease(this.leases,scope,this.report,()=>this.retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx);return true;},async tx=>{
   const result=await this.owner.replace(tx,target,expected,description),grant=await auth(tx);
   await this.audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'AUTHORIZATION.ROLE.DESCRIPTION_UPDATED',resourceType:'ROLE',resourceId:target,requestId,libraryId:null,ipAddress,oldValue:{revision:expected},newValue:{revision:result.revision}});
   await event.append(tx,target,result.revision,requestId);return result;
  }))).value;
 }
}
