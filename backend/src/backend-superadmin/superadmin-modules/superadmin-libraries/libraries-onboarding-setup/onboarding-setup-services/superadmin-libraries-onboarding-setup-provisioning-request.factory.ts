// RESPONSIBILITY: Compose explicit provisioning request metadata with verified platform permission and atomic audit/outbox.
import type {DataSource} from 'typeorm';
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
import type {EntityManager} from 'typeorm';
import {TypeOrmMasterRegistryStore} from '../../../../../core/tenant-registry/repositories/core-master-tenant-registry.repository.ts';
type Action='INSPECT'|'REQUEST'|'RETRY';
export interface ProvisioningRequestConfig {readonly masterDatabase:string;readonly platform:PlatformPolicyConfiguration;readonly permissions:Readonly<Record<Exclude<Action,'RETRY'>,string>&{RETRY?:string}>;readonly redis:{namespace:string;ttlMs:number}}
export interface ProvisioningRequestContext {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
export interface ProvisioningOperations {retry(id:string,expectedRegistryRevision:number,key:string):Promise<Readonly<{id:string;revision:number}>>;inspect(id:string):ReturnType<TypeOrmMasterRegistryStore['inspectInTransaction']>;request(id:string,expected:number,key:string):Promise<Readonly<{id:string;revision:number}>>}
export interface ProvisioningRuntime {forRequest(input:ProvisioningRequestContext):Promise<ProvisioningOperations>}
export async function bindProvisioningRequestRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:ProvisioningRequestConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void):Promise<ProvisioningRuntime>{
 const permissions=Object.freeze({...c.permissions}),keys=[permissions.INSPECT,permissions.REQUEST],db=c.masterDatabase;invariant(new Set(keys).size===2&&keys.every(k=>typeof k==='string'&&c.platform.permissions.includes(k)),'TENANT.REGISTRY.CONFIG_INVALID');
 const retryPermission=permissions.RETRY;invariant(retryPermission===undefined||(typeof retryPermission==='string'&&!keys.includes(retryPermission)&&c.platform.permissions.includes(retryPermission)),'TENANT.REGISTRY.CONFIG_INVALID');
 const retryAudit=new CoreAuditAppendRepository(db,{revision:'int32',status:['PROVISIONING_FAILED','MIGRATION_FAILED','PROVISIONING','MIGRATING']});
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),c.platform),retry=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis),owner=await TypeOrmMasterRegistryStore.bind(source,db),audit=new CoreAuditAppendRepository(db,{revision:'int32',status:['REQUESTED']}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:ProvisioningRequestContext):Promise<ProvisioningOperations>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'TENANT.REGISTRY.REQUEST_INVALID');
  const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'TENANT.REGISTRY.FORBIDDEN');const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  async function auth(tx:EntityManager,action:Action,lock:boolean):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const permission=permissions[action];invariant(typeof permission==='string','TENANT.REGISTRY.FORBIDDEN');const grant=await policy.authorize(tx,token,permission,lock);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'TENANT.REGISTRY.FORBIDDEN');return grant;}
  return Object.freeze({async retry(id:string,expectedRegistryRevision:number,key:string):Promise<Readonly<{id:string;revision:number}>>{
   invariant(typeof retryPermission==='string','TENANT.REGISTRY.FORBIDDEN');
   invariant(uuid(id)&&Number.isInteger(expectedRegistryRevision)&&expectedRegistryRevision>=0&&expectedRegistryRevision<2147483647,'TENANT.REGISTRY.INVALID');
   const target=id.toLowerCase(),{identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'libraries.provisioning.retry',key},{id:target,expectedRegistryRevision});
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,'RETRY',true);return true;},async tx=>{
    const {previous,next}=await owner.retryFailedInTransaction(tx,target,expectedRegistryRevision),grant=await auth(tx,'RETRY',true);
    await retryAudit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'TENANT.REGISTRY.RETRY',resourceType:'TENANT_REGISTRY',resourceId:target,requestId,libraryId:target,ipAddress,oldValue:{revision:previous.revision,status:previous.status},newValue:{revision:next.revision,status:next.status}});
    await outbox.append(tx,{eventType:'LIBRARIES.PROVISIONING.UPDATED',aggregateId:target,revision:next.revision,requestId,libraryId:target});
    return {id:target,revision:next.revision};
   }))).value;
  },async inspect(id:string):ReturnType<TypeOrmMasterRegistryStore['inspectInTransaction']>{invariant(uuid(id),'TENANT.REGISTRY.INVALID');const target=id.toLowerCase(),r=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,'INSPECT',false);return owner.inspectInTransaction(tx,target);});await source.transaction('REPEATABLE READ',tx=>auth(tx,'INSPECT',false));return r;},async request(id:string,expected:number,key:string):Promise<Readonly<{id:string;revision:number}>>{
   invariant(uuid(id)&&Number.isInteger(expected)&&expected>=0&&expected<=2147483647,'TENANT.REGISTRY.INVALID');const target=id.toLowerCase(),{identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'libraries.provisioning.request',key},{id:target,expected});
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,'REQUEST',true);return true;},async tx=>{
    const requested=await owner.requestDraftInTransaction(tx,target,expected),grant=await auth(tx,'REQUEST',true);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'TENANT.REGISTRY.REQUESTED',resourceType:'TENANT_REGISTRY',resourceId:target,requestId,libraryId:target,ipAddress,oldValue:null,newValue:{revision:requested.revision,status:'REQUESTED'}});
    await outbox.append(tx,{eventType:'LIBRARIES.PROVISIONING.CREATED',aggregateId:target,revision:requested.revision,requestId,libraryId:target});return {id:target,revision:requested.revision};
   }))).value;
  }});
 }});
}
