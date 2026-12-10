// RESPONSIBILITY: Bind internal notice metadata services to verified platform identity and shared retry/audit/outbox; no public route or audience authority.
// FLOW: callers in communication-notices -> superadmin-communication-notices-runtime.factory.ts

import {isIP} from 'node:net';

import {invariant,uuid} from '@/core/database/database-policy.js';
import {CorePlatformCommandPolicyService,type VerifiedPlatformIdentityPort,type PlatformPolicyConfiguration} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {CorePlatformPermissionEvidenceRepository} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {withIdempotencyLease} from '@/core/idempotency/services/core-idempotency-command.service.js';
import {CoreIdempotencyRedisLeaseService,type RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';
import {CoreResourceChangeOutboxRepository} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';

import {SuperadminCommunicationNoticesReadRepository} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-read.repository.js';
import {SuperadminCommunicationNoticesWriteRepository} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-write.repository.js';
import {SuperadminCommunicationNoticesCommandService,type NoticeAction,type NoticeCommandHost,type NoticeCommandIdentity} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices-command.service.js';
import {SuperadminCommunicationNoticesQueryService} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices-query.service.js';

import type {DataSource} from 'typeorm';
import type {NoticeTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-transaction.repository.js';
import type {NoticeMetadata} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-metadata.domain.js';

export interface NoticeRuntimeConfig {readonly masterDatabase:string;readonly scopeKey:string;readonly platform:PlatformPolicyConfiguration;readonly permissions:Readonly<Record<NoticeAction|'LIST'|'DETAIL',string>>;readonly redis:{namespace:string;ttlMs:number}}
export interface NoticeRequestContext {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
const events=Object.freeze({CREATE:'COMMUNICATION.NOTICE.CREATED',REPLACE:'COMMUNICATION.NOTICE.UPDATED',DELETE:'COMMUNICATION.NOTICE.DELETED'} as const);
export async function bindNoticeMetadataRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,config:NoticeRuntimeConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void){
 const {masterDatabase,scopeKey}=config,permissions=Object.freeze({...config.permissions});
 const keys=[permissions.CREATE,permissions.REPLACE,permissions.DELETE,permissions.LIST,permissions.DETAIL];
 invariant(uuid(scopeKey)&&scopeKey===scopeKey.toLowerCase()&&new Set(keys).size===5&&keys.every(k=>typeof k==='string'&&config.platform.permissions.includes(k)),'NOTICES.RUNTIME.CONFIG_INVALID');
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(masterDatabase),config.platform);
 const transactions=await CoreIdempotencyTransactionRepository.bind(source,masterDatabase),leases=new CoreIdempotencyRedisLeaseService(redis,config.redis);
 const audit=new CoreAuditAppendRepository(masterDatabase,{revision:'int32',deleted:'boolean'}),outbox=new CoreResourceChangeOutboxRepository(masterDatabase);
 const reads=new SuperadminCommunicationNoticesReadRepository(masterDatabase),writes=new SuperadminCommunicationNoticesWriteRepository(masterDatabase);
 return Object.freeze({async forRequest(input:NoticeRequestContext){
  const {token,requestId,ipAddress}=input;
  invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'NOTICES.RUNTIME.REQUEST_INVALID');
  const verified=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
  invariant(verified&&uuid(verified.actorId)&&uuid(verified.sessionId)&&typeof verified.expiresAtMs==='number'&&Number.isSafeInteger(verified.expiresAtMs)&&verified.expiresAtMs>Date.now(),'NOTICES.RUNTIME.IDENTITY_INVALID');
  const actor=verified.actorId.toLowerCase(),session=verified.sessionId.toLowerCase();
  async function authorize(tx:NoticeTransaction,action:NoticeAction|'LIST'|'DETAIL',lock:boolean){
   const result=await policy.authorize(tx,token,permissions[action],lock);
   invariant(result.actorId.toLowerCase()===actor&&result.sessionId.toLowerCase()===session,'NOTICES.FORBIDDEN');return result;
  }
  function check(i:NoticeCommandIdentity):void{invariant(i.actorId===actor&&i.scopeKey===scopeKey&&Object.hasOwn(events,i.operation),'NOTICES.FORBIDDEN');}
  const host:NoticeCommandHost={
   async run(i,auth,work){check(i);const retry={actorId:actor,scopeKey,operation:'communication.notice.'+i.operation.toLowerCase(),key:i.key,fingerprint:i.fingerprint};return (await withIdempotencyLease(leases,retry,report,()=>transactions.runAuthorizedReceipt(retry,async tx=>{await auth(tx);return true;},work))).value;},
   async authorize(tx,i){check(i);await authorize(tx,i.operation,true);return true;},
   async recordChange(tx,i,change){check(i);const grant=await authorize(tx,i.operation,true);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:events[i.operation],resourceType:'NOTICE',resourceId:change.id,requestId,libraryId:null,ipAddress,oldValue:change.oldRevision===null?null:{revision:change.oldRevision,deleted:false},newValue:{revision:change.newRevision,deleted:change.deleted}});
    await outbox.append(tx,{eventType:events[i.operation],aggregateId:change.id,revision:change.newRevision,requestId,libraryId:null});}
  };
  const commands=new SuperadminCommunicationNoticesCommandService(host,writes,scopeKey),queries=new SuperadminCommunicationNoticesQueryService(source,{async authorize(tx,id,resource){invariant(id===actor,'NOTICES.FORBIDDEN');await authorize(tx,resource===null?'LIST':'DETAIL',false);return true;}},reads);
  return Object.freeze({create:(key:string,draft:NoticeMetadata)=>commands.create(actor,key,draft),replace:(key:string,id:string,revision:number,draft:NoticeMetadata)=>commands.replace(actor,key,id,revision,draft),delete:(key:string,id:string,revision:number)=>commands.delete(actor,key,id,revision),list:(page:number,limit:number)=>queries.list(actor,page,limit),detail:(id:string)=>queries.detail(actor,id)});
 }});
}
