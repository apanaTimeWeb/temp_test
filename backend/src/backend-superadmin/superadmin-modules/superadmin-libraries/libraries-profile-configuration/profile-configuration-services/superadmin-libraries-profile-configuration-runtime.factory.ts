// RESPONSIBILITY: Compose self-profile access with the canonical identity owner with verified platform permission and atomic audit/outbox.
// FLOW: callers in libraries-profile-configuration -> superadmin-libraries-profile-configuration-runtime.factory.ts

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
import {CoreIdentitySelfProfileRepository,snapshotDisplayName,type ProfileTx,type SelfProfile} from '@/core/identity/repositories/core-identity-self-profile.repository.js';

import type {DataSource} from 'typeorm';

type Action='READ'|'RENAME';
export interface ProfileRuntimeConfig {readonly masterDatabase:string;readonly platform:PlatformPolicyConfiguration;readonly permissions:Readonly<Record<Action,string>>;readonly redis:{namespace:string;ttlMs:number}}
export interface ProfileRequest {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
export interface ProfileOperations {read():Promise<Readonly<SelfProfile>>;rename(expected:number,key:string,input:unknown):Promise<Readonly<{id:string;revision:number}>>}
export interface ProfileRuntime {forRequest(input:ProfileRequest):Promise<ProfileOperations>}
export async function bindProfileRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:ProfileRuntimeConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<ProfileRuntime>{
 const permissions=Object.freeze({...c.permissions}),db=c.masterDatabase,keys=[permissions.READ,permissions.RENAME];invariant(new Set(keys).size===2&&keys.every(k=>typeof k==='string'&&c.platform.permissions.includes(k)),'IDENTITY.PROFILE.CONFIG_INVALID');
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),c.platform),retry=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis),owner=new CoreIdentitySelfProfileRepository(db),audit=new CoreAuditAppendRepository(db,{revision:'int32'}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:ProfileRequest):Promise<ProfileOperations>{const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'IDENTITY.PROFILE.REQUEST_INVALID');const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'IDENTITY.PROFILE.FORBIDDEN');const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  async function auth(tx:ProfileTx,action:Action,lock:boolean):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const grant=await policy.authorize(tx,token,permissions[action],lock);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'IDENTITY.PROFILE.FORBIDDEN');return grant;}
  return Object.freeze({async read():Promise<Readonly<SelfProfile>>{const r=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,'READ',false);return owner.read(tx,actor);});await source.transaction('REPEATABLE READ',tx=>auth(tx,'READ',false));return r;},async rename(expected:number,key:string,input:unknown):Promise<Readonly<{id:string;revision:number}>>{invariant(Number.isInteger(expected)&&expected>=0&&expected<2147483647,'IDENTITY.PROFILE.INVALID');const fullName=snapshotDisplayName(input),{identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:actor,operation:'identity.profile.rename',key},{expected,fullName});return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,'RENAME',true);return true;},async tx=>{const r=await owner.rename(tx,actor,expected,{fullName}),grant=await auth(tx,'RENAME',true);await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'IDENTITY.PROFILE.UPDATED',resourceType:'PROFILE',resourceId:actor,requestId,libraryId:null,ipAddress,oldValue:{revision:expected},newValue:{revision:r.revision}});await outbox.append(tx,{eventType:'IDENTITY.PROFILE.UPDATED',aggregateId:actor,revision:r.revision,requestId,libraryId:null});return r;}))).value;}});
 }});
}
