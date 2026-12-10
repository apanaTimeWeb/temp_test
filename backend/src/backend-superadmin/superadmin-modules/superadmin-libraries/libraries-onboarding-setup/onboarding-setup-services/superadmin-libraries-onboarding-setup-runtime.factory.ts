// RESPONSIBILITY: Compose actor-owned onboarding drafts with verified platform permission and atomic audit/outbox.
// FLOW: callers in libraries-onboarding-setup -> superadmin-libraries-onboarding-setup-runtime.factory.ts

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

import {snapshotSetup,type SetupRecord} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-domain/superadmin-libraries-onboarding-setup-draft-input.domain.js';
import {SuperadminLibrariesOnboardingSetupReadRepository,type SetupTx} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-read.repository.js';
import {SuperadminLibrariesOnboardingSetupWriteRepository} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-write.repository.js';

import type {DataSource} from 'typeorm';

type Action='LIST'|'DETAIL'|'CREATE'|'REPLACE';
export interface SetupRuntimeConfig {readonly masterDatabase:string;readonly platform:PlatformPolicyConfiguration;readonly permissions:Readonly<Record<Action,string>>;readonly redis:{namespace:string;ttlMs:number}}
export interface SetupRequest {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
type Receipt=Readonly<{id:string;revision:number}>;
type Page=Readonly<{page:number;limit:number;total:number;items:readonly Readonly<SetupRecord>[]}>;
export interface SetupOperations {list(page:number,limit:number):Promise<Page>;detail(id:string):Promise<Readonly<SetupRecord>|null>;create(key:string,input:unknown):Promise<Receipt>;replace(id:string,expected:number,key:string,input:unknown):Promise<Receipt>}
export interface SetupRuntime {forRequest(input:SetupRequest):Promise<SetupOperations>}
export async function bindSetupRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:SetupRuntimeConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<SetupRuntime>{
 const permissions=Object.freeze({...c.permissions}),keys=[permissions.LIST,permissions.DETAIL,permissions.CREATE,permissions.REPLACE],db=c.masterDatabase;
 invariant(new Set(keys).size===4&&keys.every(k=>typeof k==='string'&&c.platform.permissions.includes(k)),'ONBOARDING.CONFIG.INVALID');
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),c.platform),retry=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis),reads=new SuperadminLibrariesOnboardingSetupReadRepository(db),writes=new SuperadminLibrariesOnboardingSetupWriteRepository(db),audit=new CoreAuditAppendRepository(db,{revision:'int32'}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:SetupRequest):Promise<SetupOperations>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'ONBOARDING.REQUEST.INVALID');
  const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'ONBOARDING.FORBIDDEN');const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  async function auth(tx:SetupTx,action:Action,lock:boolean):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const grant=await policy.authorize(tx,token,permissions[action],lock);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'ONBOARDING.FORBIDDEN');return grant;}
  async function read<T>(action:'LIST'|'DETAIL',work:(tx:SetupTx)=>Promise<T>):Promise<T>{const r=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,action,false);return work(tx);});await source.transaction('REPEATABLE READ',tx=>auth(tx,action,false));return r;}
  async function mutate(id:string|null,expected:number|null,key:string,input:unknown):Promise<Receipt>{const draft=snapshotSetup(input),action=id===null?'CREATE':'REPLACE',type=id===null?'LIBRARIES.ONBOARDING.CREATED':'LIBRARIES.ONBOARDING.UPDATED';const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:id??actor,operation:'libraries.onboarding.'+action.toLowerCase(),key},{id,expected,draft});
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,action,true);return true;},async tx=>{const result=await writes.save(tx,actor,id,expected,draft),grant=await auth(tx,action,true);await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:type,resourceType:'ONBOARDING',resourceId:result.id,requestId,libraryId:null,ipAddress,oldValue:expected===null?null:{revision:expected},newValue:{revision:result.revision}});await outbox.append(tx,{eventType:type,aggregateId:result.id,revision:result.revision,requestId,libraryId:null});return result;}))).value;
  }
  return Object.freeze({async list(page:number,limit:number):Promise<Page>{return read('LIST',tx=>reads.list(tx,actor,page,limit));},async detail(id:string):Promise<Readonly<SetupRecord>|null>{invariant(uuid(id),'ONBOARDING.READ.INVALID');return read('DETAIL',tx=>reads.detail(tx,actor,id.toLowerCase()));},async create(key:string,input:unknown):Promise<Receipt>{return mutate(null,null,key,input);},async replace(id:string,expected:number,key:string,input:unknown):Promise<Receipt>{invariant(uuid(id)&&Number.isInteger(expected)&&expected>=0&&expected<2147483647,'ONBOARDING.DRAFT.INVALID');return mutate(id.toLowerCase(),expected,key,input);}});
 }});
}
