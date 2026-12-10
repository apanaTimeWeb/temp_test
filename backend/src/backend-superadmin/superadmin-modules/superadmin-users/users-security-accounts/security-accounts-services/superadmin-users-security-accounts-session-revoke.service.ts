// RESPONSIBILITY: Compose identity-owned session revocation with verified authorization and durable receipt/audit.
// FLOW: controller/service callers -> SuperadminUsersSecurityAccountsSessionRevokeService -> VerifiedPlatformIdentityPort | CorePlatformCommandPolicyService | CoreIdentitySessionRevokeRepository | CoreIdempotencyTransactionRepository | RetryLeasePort | CoreAuditAppendRepository | SessionRevocationEventPort

// The host must bind an approved transactional revocation event and Redis reconciliation owner before use.

import {isIP} from 'node:net';

import {invariant,uuid} from '@/core/database/database-policy.js';
import {prepareIdempotentCommand} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import {withIdempotencyLease,type RetryLeasePort} from '@/core/idempotency/services/core-idempotency-command.service.js';

import type {PermissionTransaction} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import type {CorePlatformCommandPolicyService,VerifiedPlatformIdentityPort} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CoreIdentitySessionRevokeRepository} from '@/core/identity/repositories/core-identity-session-revoke.repository.js';
import type {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';
import type {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';

// Proposed internal port, not a registered event or proof of cache invalidation.
export interface SessionRevocationEventPort {append(tx:PermissionTransaction,value:Readonly<{id:string;revision:number;requestId:string}>):Promise<void>}
/**
 * superadmin-users-security-accounts-session-revoke.service implementation.
 */
export class SuperadminUsersSecurityAccountsSessionRevokeService {
 constructor(private readonly identity:VerifiedPlatformIdentityPort,private readonly policy:Pick<CorePlatformCommandPolicyService,'authorize'>,private readonly owner:Pick<CoreIdentitySessionRevokeRepository,'revoke'>,private readonly retry:Pick<CoreIdempotencyTransactionRepository,'runAuthorizedReceipt'>,private readonly leases:RetryLeasePort,private readonly audit:Pick<CoreAuditAppendRepository,'append'>,private readonly permission:string,private readonly report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void,private readonly event?:SessionRevocationEventPort){}
 async revoke(request:{token:string;requestId:string;ipAddress:string|null},userId:string,sessionId:string,revision:number,key:string){
  const event=this.event;invariant(event&&typeof event.append==='function','IDENTITY.SESSION_REVOKE.EVENT_CONTRACT_MISSING');
  const {token,requestId,ipAddress}=request;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&uuid(userId)&&uuid(sessionId)&&Number.isInteger(revision)&&revision>=0&&revision<2147483647&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'IDENTITY.SESSION_REVOKE.INVALID');
  const target=userId.toLowerCase(),session=sessionId.toLowerCase(),v=await this.identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
  invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'IDENTITY.SESSION_REVOKE.FORBIDDEN');
  const actor=v.actorId.toLowerCase(),actorSession=v.sessionId.toLowerCase();invariant(session!==actorSession,'IDENTITY.SESSION_REVOKE.SELF_LOGOUT_REQUIRED');
  const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'users.security.session.revoke',key},{userId:target,sessionId:session,revision});
  const authorize=async(tx:PermissionTransaction)=>{const grant=await this.policy.authorize(tx,token,this.permission,true);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===actorSession,'IDENTITY.SESSION_REVOKE.FORBIDDEN');return grant;};
  return (await withIdempotencyLease(this.leases,scope,this.report,()=>this.retry.runAuthorizedReceipt(scope,async tx=>{await authorize(tx);return true;},async tx=>{
   const result=await this.owner.revoke(tx,target,session,revision);invariant(result.id===session&&result.revision===revision+1,'IDENTITY.SESSION_REVOKE.CONFLICT');const grant=await authorize(tx);
   await this.audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'IDENTITY.SESSION.REVOKED',resourceType:'SESSION',resourceId:session,requestId,libraryId:null,ipAddress,oldValue:{revision,revoked:false},newValue:{revision:result.revision,revoked:true}});
   await event.append(tx,Object.freeze({id:session,revision:result.revision,requestId}));return result;
  }))).value;
 }
}
