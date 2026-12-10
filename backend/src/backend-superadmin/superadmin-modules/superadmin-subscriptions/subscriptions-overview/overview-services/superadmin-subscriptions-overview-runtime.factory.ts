// RESPONSIBILITY: Compose library-scoped draft commands and reads with verified platform permission and atomic audit/outbox.
// FLOW: callers in subscriptions-overview -> superadmin-subscriptions-overview-runtime.factory.ts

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

import {subId,draftInput,revision,pageInput,type SubscriptionSnapshot,type SubscriptionPage} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-subscription.domain.js';
import {SuperadminSubscriptionsOverviewReadRepository} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-read.repository.js';
import {SuperadminSubscriptionsOverviewWriteRepository,type DraftReceipt} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-write.repository.js';

import type {DataSource} from 'typeorm';
import type {SubscriptionTx} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-transaction.repository.js';

type Action='LIST'|'DETAIL'|'CREATE'|'REPLACE';
export interface SubscriptionRuntimeConfig {readonly masterDatabase:string;readonly platform:PlatformPolicyConfiguration;readonly permissions:Readonly<Record<Action,string>>;readonly redis:{namespace:string;ttlMs:number}}
export interface SubscriptionRequest {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
export interface SubscriptionOperations {list(libraryId:string,page:number,limit:number):Promise<Readonly<SubscriptionPage>>;detail(libraryId:string,id:string):Promise<Readonly<SubscriptionSnapshot>|null>;create(libraryId:string,key:string,input:unknown):Promise<Readonly<DraftReceipt>>;replace(libraryId:string,id:string,expected:number,key:string,input:unknown):Promise<Readonly<DraftReceipt>>}
export interface SubscriptionRuntime {forRequest(input:SubscriptionRequest):Promise<SubscriptionOperations>}
export async function bindSubscriptionRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:SubscriptionRuntimeConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<SubscriptionRuntime>{
 const permissions=Object.freeze({...c.permissions}),keys=[permissions.LIST,permissions.DETAIL,permissions.CREATE,permissions.REPLACE],db=c.masterDatabase;
 invariant(new Set(keys).size===4&&keys.every(k=>typeof k==='string'&&c.platform.permissions.includes(k)),'SUBSCRIPTIONS.CONFIG.INVALID');
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),c.platform),retry=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis);
 const reads=new SuperadminSubscriptionsOverviewReadRepository(db),writes=new SuperadminSubscriptionsOverviewWriteRepository(db),audit=new CoreAuditAppendRepository(db,{revision:'int32',status:['DRAFT']}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:SubscriptionRequest):Promise<SubscriptionOperations>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'SUBSCRIPTIONS.REQUEST.INVALID');
  const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'SUBSCRIPTIONS.FORBIDDEN');const actor=subId(v.actorId),session=subId(v.sessionId);
  async function auth(tx:SubscriptionTx,action:Action,lock:boolean):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const grant=await policy.authorize(tx,token,permissions[action],lock);invariant(subId(grant.actorId)===actor&&subId(grant.sessionId)===session,'SUBSCRIPTIONS.FORBIDDEN');return grant;}
  async function read<T>(action:'LIST'|'DETAIL',work:(tx:SubscriptionTx)=>Promise<T>):Promise<T>{const result=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,action,false);return work(tx);});await source.transaction('REPEATABLE READ',tx=>auth(tx,action,false));return result;}
  async function mutate(libraryId:string,id:string|null,expected:number|null,key:string,input:unknown):Promise<Readonly<DraftReceipt>>{
   const library=subId(libraryId),draft=draftInput(input),action=id===null?'CREATE':'REPLACE',type=id===null?'SUBSCRIPTIONS.SUBSCRIPTION.CREATED':'SUBSCRIPTIONS.SUBSCRIPTION.UPDATED';
   const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:library,operation:'subscriptions.draft.'+action.toLowerCase(),key},{library,id,expected,draft});
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,action,true);return true;},async tx=>{
    const result=id===null?await writes.create(tx,library,draft):await writes.replace(tx,library,id,expected!,draft);const grant=await auth(tx,action,true);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:type,resourceType:'SUBSCRIPTION',resourceId:result.id,requestId,libraryId:library,ipAddress,oldValue:expected===null?null:{revision:expected,status:'DRAFT'},newValue:{revision:result.revision,status:'DRAFT'}});
    await outbox.append(tx,{eventType:type,aggregateId:result.id,revision:result.revision,requestId,libraryId:library});return result;
   }))).value;
  }
  return Object.freeze({async list(libraryId:string,page:number,limit:number):Promise<Readonly<SubscriptionPage>>{const library=subId(libraryId);pageInput(page,limit);return read('LIST',tx=>reads.list(tx,library,page,limit));},async detail(libraryId:string,id:string):Promise<Readonly<SubscriptionSnapshot>|null>{const library=subId(libraryId),key=subId(id);return read('DETAIL',tx=>reads.detail(tx,library,key));},async create(libraryId:string,key:string,input:unknown):Promise<Readonly<DraftReceipt>>{return mutate(libraryId,null,null,key,input);},async replace(libraryId:string,id:string,expected:number,key:string,input:unknown):Promise<Readonly<DraftReceipt>>{return mutate(libraryId,subId(id),revision(expected),key,input);}});
 }});
}
