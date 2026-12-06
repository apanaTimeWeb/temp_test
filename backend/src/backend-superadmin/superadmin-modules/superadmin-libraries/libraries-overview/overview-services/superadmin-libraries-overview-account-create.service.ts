// RESPONSIBILITY: Compose a separately authorized library account invitation command with canonical identity owner.
// Existing assigned non-active user only; no creation of a new user, permission assignment, delivery or credential activation.
import type {DataSource,EntityManager} from 'typeorm';
import {isIP} from 'node:net';
import {invariant,uuid} from '../../../../../core/database/database-policy.ts';
import {CorePlatformCommandPolicyService,type VerifiedPlatformIdentityPort,type PlatformPolicyConfiguration} from '../../../../../core/authorization/services/core-platform-command-policy.service.ts';
import {CorePlatformPermissionEvidenceRepository} from '../../../../../core/authorization/repositories/core-platform-permission-evidence.repository.ts';
import {CoreIdempotencyTransactionRepository} from '../../../../../core/idempotency/repositories/core-idempotency-transaction.repository.ts';
import {prepareIdempotentCommand} from '../../../../../core/idempotency/domain/core-idempotency-request.domain.ts';
import {withIdempotencyLease} from '../../../../../core/idempotency/services/core-idempotency-command.service.ts';
import {CoreIdempotencyRedisLeaseService,type RedisLeaseCommandPort} from '../../../../../core/idempotency/services/core-idempotency-redis-lease.service.ts';
import {CoreAuditAppendRepository} from '../../../../../core/audit/repositories/core-audit-append.repository.ts';
import {CoreResourceChangeOutboxRepository} from '../../../../../core/event-infrastructure/repositories/core-resource-change-outbox.repository.ts';
import {CoreIdentityLibraryInvitationRepository,InvitationTokenCodec,type InvitationConfig} from '../../../../../core/identity/repositories/core-identity-library-invitation.repository.ts';
export interface LibraryInvitationRuntimeConfig {readonly masterDatabase:string;readonly platform:PlatformPolicyConfiguration;readonly permission:string;readonly invitation:InvitationConfig;readonly redis:{namespace:string;ttlMs:number}}
export interface LibraryInvitationRequest {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
export interface LibraryInvitationOperation {issue(libraryId:string,userId:string,key:string):Promise<Readonly<{id:string;revision:number}>>}
export interface LibraryInvitationRuntime {forRequest(input:LibraryInvitationRequest):Promise<LibraryInvitationOperation>}
export async function bindLibraryAccountInvitationRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:LibraryInvitationRuntimeConfig,secret:Uint8Array,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<LibraryInvitationRuntime>{
 const {masterDatabase:db,permission,platform}=c,invitation=Object.freeze({...c.invitation});
 invariant(typeof permission==='string'&&platform.permissions.includes(permission)&&invitation.roleScope!==platform.platformRoleScope&&invitation.userStatus!==platform.activeUserStatus,'IDENTITY.INVITATION.CONFIG_INVALID');
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),platform);
 const receipts=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis),owner=new CoreIdentityLibraryInvitationRepository(db,invitation,new InvitationTokenCodec(secret));
 const audit=new CoreAuditAppendRepository(db,{status:['PENDING']}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:LibraryInvitationRequest):Promise<LibraryInvitationOperation>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'IDENTITY.INVITATION.REQUEST_INVALID');
  const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
  invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'IDENTITY.INVITATION.FORBIDDEN');
  const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  async function auth(tx:EntityManager):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const grant=await policy.authorize(tx,token,permission,true);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'IDENTITY.INVITATION.FORBIDDEN');return grant;}
  return Object.freeze({async issue(libraryId:string,userId:string,key:string):Promise<Readonly<{id:string;revision:number}>>{
   invariant(uuid(libraryId)&&uuid(userId),'IDENTITY.INVITATION.INVALID');const library=libraryId.toLowerCase(),user=userId.toLowerCase();
   const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:library,operation:'libraries.account.invitation.issue',key},{library,user,...invitation});
   return (await withIdempotencyLease(leases,scope,report,()=>receipts.runAuthorizedReceipt(scope,async tx=>{await auth(tx);return true;},async tx=>{
    const result=await owner.issue(tx,library,user),grant=await auth(tx);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'IDENTITY.INVITATION.CREATED',resourceType:'INVITATION',resourceId:result.id,requestId,libraryId:library,ipAddress,oldValue:null,newValue:{status:'PENDING'}});
    await outbox.append(tx,{eventType:'IDENTITY.INVITATION.CREATED',aggregateId:result.id,revision:0,requestId,libraryId:library});return result;
   }))).value;
  }});
 }});
}
