// RESPONSIBILITY: Internal administrative display-name update with retry, audit and outbox evidence.
// FLOW: controller/service callers -> SuperadminUsersDirectoryUserUpdateService -> CoreIdentityAdminProfileWriteRepository | VerifiedPlatformIdentityPort | CorePlatformCommandPolicyService | CoreIdempotencyTransactionRepository | RetryLeasePort | CoreAuditAppendRepository | CoreResourceChangeOutboxRepository

// Host must provide independently verified permission key and transaction dependencies; no public route.

import {isIP} from 'node:net';

import {invariant,uuid} from '@/core/database/database-policy.js';
import {CoreIdentityAdminProfileWriteRepository,snapshotAdminDisplayName} from '@/core/identity/repositories/core-identity-admin-profile-write.repository.js';
import {prepareIdempotentCommand} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import {withIdempotencyLease,type RetryLeasePort} from '@/core/idempotency/services/core-idempotency-command.service.js';

import type {CorePlatformCommandPolicyService,VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import type {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';
import type {CoreResourceChangeOutboxRepository} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';

/**
 * superadmin-users-directory-user-update.service implementation.
 */
export class SuperadminUsersDirectoryUserUpdateService {
 constructor(private readonly owner:CoreIdentityAdminProfileWriteRepository,private readonly identity:VerifiedPlatformIdentityPort,private readonly policy:CorePlatformCommandPolicyService,private readonly retry:CoreIdempotencyTransactionRepository,private readonly leases:RetryLeasePort,private readonly audit:CoreAuditAppendRepository,private readonly outbox:CoreResourceChangeOutboxRepository,private readonly permission:string,private readonly report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void){}
 async rename(request:{token:string;requestId:string;ipAddress:string|null},id:string,expected:number,key:string,input:unknown){
  const {token,requestId,ipAddress}=request;
  invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&uuid(id)&&Number.isInteger(expected)&&expected>=0&&expected<2147483647&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'IDENTITY.ADMIN_PROFILE.INVALID');
  const target=id.toLowerCase(),name=snapshotAdminDisplayName(input);
  const v=await this.identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
  invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'IDENTITY.ADMIN_PROFILE.FORBIDDEN');
  const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'users.directory.rename',key},{id:target,expected,name});
  const auth=async(tx:PermissionTransaction)=>{const grant=await this.policy.authorize(tx,token,this.permission,true);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'IDENTITY.ADMIN_PROFILE.FORBIDDEN');return grant;};
  return (await withIdempotencyLease(this.leases,scope,this.report,()=>this.retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx);return true;},async tx=>{
   const result=await this.owner.rename(tx,target,expected,name),grant=await auth(tx);
   await this.audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'IDENTITY.PROFILE.UPDATED',resourceType:'USER',resourceId:target,requestId,libraryId:null,ipAddress,oldValue:{revision:expected},newValue:{revision:result.revision}});
   await this.outbox.append(tx,{eventType:'IDENTITY.PROFILE.UPDATED',aggregateId:target,revision:result.revision,requestId,libraryId:null});return result;
  }))).value;
 }
}
