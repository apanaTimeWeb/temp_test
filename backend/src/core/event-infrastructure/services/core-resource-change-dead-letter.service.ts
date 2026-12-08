// RESPONSIBILITY: Bind internal DLQ inspection/retry to verified platform RBAC, durable replay and audit; no public route.
import type {DataSource} from 'typeorm';
import {isIP} from 'node:net';
import {invariant,uuid} from '@/core/database/database-policy.js';
import {CorePlatformCommandPolicyService,type VerifiedPlatformIdentityPort,type PlatformPolicyConfiguration} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {CorePlatformPermissionEvidenceRepository} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import {CoreIdempotencyTransactionRepository,type IdempotencyReplay} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {prepareIdempotentCommand} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import type {MutationResponse} from '@/core/idempotency/domain/core-idempotency-response.domain.js';
import {withIdempotencyLease} from '@/core/idempotency/services/core-idempotency-command.service.js';
import {CoreIdempotencyRedisLeaseService,type RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';
import {CoreResourceChangeDeadLetterRepository,deadLetterVersion,deadLetterPageInput,type DeadLetterView,type DeadLetterPage} from '@/core/event-infrastructure/repositories/core-resource-change-dead-letter.repository.js';
import type {EventWriteTransaction} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
export interface DeadLetterConfig {readonly masterDatabase:string;readonly scopeKey:string;readonly platform:PlatformPolicyConfiguration;readonly inspectPermission:string;readonly retryPermission:string;readonly redis:{namespace:string;ttlMs:number}}
export interface DeadLetterContext {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
export interface DeadLetterOperations {list(page:number,limit:number):Promise<Readonly<DeadLetterPage>>;inspect(id:string):Promise<Readonly<DeadLetterView>|null>;retry(id:string,attempts:number,version:string,key:string):Promise<IdempotencyReplay<Readonly<MutationResponse>>>}
export interface DeadLetterRuntime {forRequest(input:DeadLetterContext):Promise<DeadLetterOperations>}
export async function bindDeadLetterRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,input:DeadLetterConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<DeadLetterRuntime>{
 const {masterDatabase,scopeKey,inspectPermission,retryPermission}=input;
 invariant(uuid(scopeKey)&&scopeKey===scopeKey.toLowerCase()&&inspectPermission!==retryPermission&&[inspectPermission,retryPermission].every(x=>typeof x==='string'&&input.platform.permissions.includes(x)),'EVENT.DLQ.CONFIG_INVALID');
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(masterDatabase),input.platform);
 const retry=await CoreIdempotencyTransactionRepository.bind(source,masterDatabase),leases=new CoreIdempotencyRedisLeaseService(redis,input.redis);
 const repo=new CoreResourceChangeDeadLetterRepository(masterDatabase),audit=new CoreAuditAppendRepository(masterDatabase,{attemptCount:'int32',status:['DEAD_LETTER','PENDING']});
 return Object.freeze({async forRequest(input:DeadLetterContext):Promise<DeadLetterOperations>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'EVENT.DLQ.REQUEST_INVALID');
  const principal=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};
  invariant(principal&&uuid(principal.actorId)&&uuid(principal.sessionId)&&typeof principal.expiresAtMs==='number'&&Number.isSafeInteger(principal.expiresAtMs)&&principal.expiresAtMs>Date.now(),'EVENT.DLQ.FORBIDDEN');
  const actor=principal.actorId.toLowerCase(),session=principal.sessionId.toLowerCase();
  async function authorize(tx:EventWriteTransaction,write:boolean){const result=await policy.authorize(tx,token,write?retryPermission:inspectPermission,write);invariant(result.actorId.toLowerCase()===actor&&result.sessionId.toLowerCase()===session,'EVENT.DLQ.FORBIDDEN');return result;}
  return Object.freeze({async list(page:number,limit:number):Promise<Readonly<DeadLetterPage>>{
   deadLetterPageInput(page,limit);
   const result=await source.transaction('REPEATABLE READ',async tx=>{await authorize(tx,false);return repo.list(tx,page,limit);});
   await source.transaction('REPEATABLE READ',tx=>authorize(tx,false));return result;
  },async inspect(id:string):Promise<Readonly<DeadLetterView>|null>{
   invariant(uuid(id),'EVENT.DLQ.INPUT_INVALID');const canonical=id.toLowerCase();
   const result=await source.transaction('REPEATABLE READ',async tx=>{await authorize(tx,false);return repo.inspect(tx,canonical);});
   await source.transaction('REPEATABLE READ',tx=>authorize(tx,false));return result;
  },async retry(id:string,attempts:number,version:string,key:string):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
   invariant(uuid(id)&&Number.isInteger(attempts)&&attempts>=1&&attempts<=2147483647&&deadLetterVersion(version),'EVENT.DLQ.INPUT_INVALID');const canonical=id.toLowerCase();
   const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey,operation:'platform.outbox.retry',key},{id:canonical,attempts,version});
   const responsePolicy={approve(r:Readonly<MutationResponse>):boolean{const b=r.body as Record<string,unknown>,d=b.data as Record<string,unknown>;return r.statusCode===200&&b.message==='EVENT.DLQ.REQUEUED'&&d!==null&&typeof d==='object'&&Reflect.ownKeys(d).length===3&&d.id===canonical&&uuid(d.eventId)&&d.previousAttempts===attempts;}};
   return withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedResponse(scope,responsePolicy,async tx=>{await authorize(tx,true);return true;},async tx=>{
    const row=await repo.lockForRetry(tx,canonical,attempts,version);const grant=await authorize(tx,true);await repo.requeue(tx,row);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'EVENT.DLQ.REQUEUED',resourceType:'OUTBOX_EVENT',resourceId:row.id,requestId,libraryId:null,ipAddress,oldValue:{attemptCount:attempts,status:'DEAD_LETTER'},newValue:{attemptCount:0,status:'PENDING'}});
    return {statusCode:200,body:{success:true,message:'EVENT.DLQ.REQUEUED',requestId,data:{id:canonical,eventId:row.eventId,previousAttempts:attempts}}};
   }));
  }});
 }});
}
