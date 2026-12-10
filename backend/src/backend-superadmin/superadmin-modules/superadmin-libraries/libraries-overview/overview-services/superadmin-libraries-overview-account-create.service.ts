// RESPONSIBILITY: Compose a separately authorized library account invitation command with canonical identity owner.
// FLOW: controller/service callers -> superadmin-libraries-overview-account-create.service.ts -> domain rules only

/**
 * superadmin-libraries-overview-account-create.service module.
 */
// Pending identity and role creation require separately configured grants. No delivery or credential activation.

import {isIP} from 'node:net';

import {invariant,uuid} from '@/core/database/database-policy.js';
import {CorePlatformCommandPolicyService,type VerifiedPlatformIdentityPort,type PlatformPolicyConfiguration} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {CorePlatformPermissionEvidenceRepository} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {prepareIdempotentCommand} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import {withIdempotencyLease} from '@/core/idempotency/services/core-idempotency-command.service.js';
import {CoreIdempotencyRedisLeaseService,type RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';
import {CoreResourceChangeOutboxRepository} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
import {CoreIdentityLibraryInvitationRepository,InvitationTokenCodec,type InvitationConfig} from '@/core/identity/repositories/core-identity-library-invitation.repository.js';
import {CoreIdentityPendingUserRepository,snapshotPendingUser} from '@/core/identity/repositories/core-identity-pending-user.repository.js';
import {CoreLibraryPendingRoleAssignmentRepository} from '@/core/authorization/repositories/core-library-pending-role-assignment.repository.js';

import type {DataSource,EntityManager} from 'typeorm';

export interface LibraryInvitationRuntimeConfig {readonly masterDatabase:string;readonly platform:PlatformPolicyConfiguration;readonly permission:string;readonly createPermissions?:Readonly<{CREATE_ACCOUNT:string;ASSIGN_ROLE:string}>;readonly invitation:InvitationConfig;readonly redis:{namespace:string;ttlMs:number}}
export interface LibraryInvitationRequest {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
export interface LibraryInvitationOperation {createPending(libraryId:string,input:unknown,key:string):Promise<Readonly<{id:string;revision:number}>>;issue(libraryId:string,userId:string,key:string):Promise<Readonly<{id:string;revision:number}>>}
export interface LibraryInvitationRuntime {forRequest(input:LibraryInvitationRequest):Promise<LibraryInvitationOperation>}
export async function bindLibraryAccountInvitationRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:LibraryInvitationRuntimeConfig,secret:Uint8Array,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<LibraryInvitationRuntime>{
 const {masterDatabase:db,permission,platform}=c,invitation=Object.freeze({...c.invitation});
 invariant(typeof permission==='string'&&platform.permissions.includes(permission)&&invitation.roleScope!==platform.platformRoleScope&&invitation.userStatus!==platform.activeUserStatus,'IDENTITY.INVITATION.CONFIG_INVALID');
 const createPermissions=c.createPermissions===undefined?undefined:Object.freeze({...c.createPermissions});
 invariant(createPermissions===undefined||(new Set([permission,createPermissions.CREATE_ACCOUNT,createPermissions.ASSIGN_ROLE]).size===3&&[createPermissions.CREATE_ACCOUNT,createPermissions.ASSIGN_ROLE].every(k=>typeof k==='string'&&platform.permissions.includes(k))),'IDENTITY.INVITATION.CONFIG_INVALID');
 const userOwner=new CoreIdentityPendingUserRepository(db,invitation.userStatus,platform.activeUserStatus),roleOwner=new CoreLibraryPendingRoleAssignmentRepository(db,{roleId:invitation.roleId,roleScope:invitation.roleScope,pendingStatus:invitation.userStatus,platformScope:platform.platformRoleScope,activeStatus:platform.activeUserStatus});
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),platform);
 const receipts=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis),owner=new CoreIdentityLibraryInvitationRepository(db,invitation,new InvitationTokenCodec(secret));
 const audit=new CoreAuditAppendRepository(db,{status:['PENDING']}),pendingAudit=new CoreAuditAppendRepository(db,{pending:'boolean'}),assignmentAudit=new CoreAuditAppendRepository(db,{assigned:'boolean'}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:LibraryInvitationRequest):Promise<LibraryInvitationOperation>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'IDENTITY.INVITATION.REQUEST_INVALID');
  const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
  invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'IDENTITY.INVITATION.FORBIDDEN');
  const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  async function auth(tx:EntityManager,required=permission):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const grant=await policy.authorize(tx,token,required,true);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'IDENTITY.INVITATION.FORBIDDEN');return grant;}
  return Object.freeze({async createPending(libraryId:string,input:unknown,key:string):Promise<Readonly<{id:string;revision:number}>>{
   invariant(createPermissions!==undefined,'IDENTITY.INVITATION.FORBIDDEN');invariant(uuid(libraryId),'IDENTITY.INVITATION.INVALID');const library=libraryId.toLowerCase(),data=snapshotPendingUser(input);
   const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:library,operation:'libraries.account.pending.create',key},{library,data,...invitation});
   const authorize=async(tx:EntityManager):Promise<boolean>=>{await auth(tx,createPermissions.CREATE_ACCOUNT);await auth(tx,createPermissions.ASSIGN_ROLE);await auth(tx);return true;};
   return (await withIdempotencyLease(leases,scope,report,()=>receipts.runAuthorizedReceipt(scope,authorize,async tx=>{
    const user=await userOwner.create(tx,library,data),assignment=await roleOwner.assign(tx,library,user.id),result=await owner.issue(tx,library,user.id);
    const createGrant=await auth(tx,createPermissions.CREATE_ACCOUNT),assignGrant=await auth(tx,createPermissions.ASSIGN_ROLE),inviteGrant=await auth(tx);
    await pendingAudit.append(tx,{actorId:actor,actorRole:createGrant.evidence.roleId,operation:'IDENTITY.USER.CREATED',resourceType:'USER',resourceId:user.id,requestId,libraryId:library,ipAddress,oldValue:null,newValue:{pending:true}});
    await outbox.append(tx,{eventType:'IDENTITY.USER.CREATED',aggregateId:user.id,revision:0,requestId,libraryId:null});
    await assignmentAudit.append(tx,{actorId:actor,actorRole:assignGrant.evidence.roleId,operation:'AUTHORIZATION.ASSIGNMENT.CREATED',resourceType:'ASSIGNMENT',resourceId:assignment.id,requestId,libraryId:library,ipAddress,oldValue:null,newValue:{assigned:true}});
    await outbox.append(tx,{eventType:'AUTHORIZATION.ASSIGNMENT.CREATED',aggregateId:assignment.id,revision:0,requestId,libraryId:library});
    await audit.append(tx,{actorId:actor,actorRole:inviteGrant.evidence.roleId,operation:'IDENTITY.INVITATION.CREATED',resourceType:'INVITATION',resourceId:result.id,requestId,libraryId:library,ipAddress,oldValue:null,newValue:{status:'PENDING'}});
    await outbox.append(tx,{eventType:'IDENTITY.INVITATION.CREATED',aggregateId:result.id,revision:0,requestId,libraryId:library});return result;
   }))).value;
  },async issue(libraryId:string,userId:string,key:string):Promise<Readonly<{id:string;revision:number}>>{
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
