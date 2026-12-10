// RESPONSIBILITY: Compose explicit onboarding handoff with verified platform permission and atomic audit/outbox.
// FLOW: callers in libraries-onboarding-setup -> superadmin-libraries-onboarding-setup-handoff.factory.ts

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

import {SuperadminLibrariesOnboardingSetupHandoffRepository,handoffCode,type HandoffEvidence} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-handoff.repository.js';

import type {DataSource} from 'typeorm';
import type {SetupTx} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-read.repository.js';
import type {LibraryReceipt} from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

type Action='INSPECT'|'HANDOFF';
export interface HandoffConfig {readonly masterDatabase:string;readonly platform:PlatformPolicyConfiguration;readonly permissions:Readonly<Record<Action,string>>;readonly redis:{namespace:string;ttlMs:number}}
export interface HandoffRequest {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
export interface HandoffOperations {inspect(id:string):Promise<Readonly<HandoffEvidence>|null>;handoff(id:string,expected:number,key:string,input:unknown):Promise<Readonly<LibraryReceipt>>}
export interface HandoffRuntime {forRequest(input:HandoffRequest):Promise<HandoffOperations>}
export async function bindHandoffRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:HandoffConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<HandoffRuntime>{
 const permissions=Object.freeze({...c.permissions}),keys=[permissions.INSPECT,permissions.HANDOFF],db=c.masterDatabase;invariant(new Set(keys).size===2&&keys.every(k=>typeof k==='string'&&c.platform.permissions.includes(k)),'ONBOARDING.HANDOFF.CONFIG_INVALID');
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),c.platform),retry=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis),owner=new SuperadminLibrariesOnboardingSetupHandoffRepository(db),audit=new CoreAuditAppendRepository(db,{revision:'int32',linked:'boolean'}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:HandoffRequest):Promise<HandoffOperations>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'ONBOARDING.HANDOFF.REQUEST_INVALID');
  const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'ONBOARDING.HANDOFF.FORBIDDEN');const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  async function auth(tx:SetupTx,action:Action,lock:boolean):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const grant=await policy.authorize(tx,token,permissions[action],lock);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'ONBOARDING.HANDOFF.FORBIDDEN');return grant;}
  return Object.freeze({async inspect(id:string):Promise<Readonly<HandoffEvidence>|null>{invariant(uuid(id),'ONBOARDING.HANDOFF.INVALID');const target=id.toLowerCase(),result=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,'INSPECT',false);return owner.evidence(tx,actor,target);});await source.transaction('REPEATABLE READ',tx=>auth(tx,'INSPECT',false));return result;},async handoff(id:string,expected:number,key:string,input:unknown):Promise<Readonly<LibraryReceipt>>{
   invariant(uuid(id)&&Number.isInteger(expected)&&expected>=0&&expected<2147483647,'ONBOARDING.HANDOFF.INVALID');const target=id.toLowerCase(),code=handoffCode(input),{identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'libraries.onboarding.handoff',key},{id:target,expected,code});
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,'HANDOFF',true);return true;},async tx=>{
    const library=await owner.handoff(tx,actor,target,expected,code),grant=await auth(tx,'HANDOFF',true);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.ONBOARDING.LINKED',resourceType:'ONBOARDING',resourceId:target,requestId,libraryId:library.id,ipAddress,oldValue:{revision:expected,linked:false},newValue:{revision:expected+1,linked:true}});
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.LIBRARY.CREATED',resourceType:'LIBRARY',resourceId:library.id,requestId,libraryId:library.id,ipAddress,oldValue:null,newValue:{revision:0,linked:true}});
    await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.CREATED',aggregateId:library.id,revision:0,requestId,libraryId:library.id});
    await outbox.append(tx,{eventType:'LIBRARIES.ONBOARDING.UPDATED',aggregateId:target,revision:expected+1,requestId,libraryId:null});return library;
   }))).value;
  }});
 }});
}
