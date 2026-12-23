// RESPONSIBILITY: Owner-local approved metadata command integration; no Nest route registered.
// FLOW: SuperadminPlansPricingCatalogHttpBoundary | superadmin-plans-pricing-catalog-runtime.factory.ts -> SuperadminPlansPricingCatalogActivationService -> Repository | CorePlatformCommandPolicyService | CoreIdempotencyCommandService | CoreResourceChangeOutboxRepository | PlanDependencyEvidence | PlanActivationConfiguration

// Security, lifecycle, audit, outbox and durable replay share the same PostgreSQL transaction.

import {isIP} from 'node:net';

import { HttpStatus, InternalServerErrorException } from '@nestjs/common';

import {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';

import {own,uuid,type PlanSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import {parsePlanWireDraft,parsePlanIfMatch,matchesPlanWireSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-transport.domain.js';
import {SuperadminPlansPricingCatalogWriteService} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-write.service.js';

import type {AuditProjectionPolicy} from '@/core/audit/domain/core-audit-projection.domain.js';
import type {CorePlatformCommandPolicyService} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {CoreResourceChangeOutboxRepository} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
import type {CoreIdempotencyCommandService} from '@/core/idempotency/services/core-idempotency-command.service.js';
import type {MutationResponse} from '@/core/idempotency/domain/core-idempotency-response.domain.js';
import type {IdempotencyReplay} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import type {SuperadminPlansPricingCatalogWriteRepository,WriteTransaction,WriteReceipt} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.js';

type Candidate=Readonly<Omit<PlanSnapshot,'id'|'revision'>>;
type Operation='CREATE'|'REPLACE';
type Repository=Pick<SuperadminPlansPricingCatalogWriteRepository,'lockCurrent'|'insert'|'replace'>;
export interface TrustedPlanRequest {readonly actorId:string;readonly accessToken:string;readonly requestId:string;readonly ipAddress:string|null}
export interface PlanActivationConfiguration {readonly scopeKey:string;readonly createPermission:string;readonly replacePermission:string;readonly currencies:readonly string[]}
export interface PlanDependencyEvidence {
 // Must be authoritative, transaction-bound and coordinated with the dependency owner's write path.
 hasAnyReference(tx:WriteTransaction,id:string):Promise<boolean>;
}
const protectedFields=["currency","branchLimit","memberLimit","adminLimit","staffLimit","seatLimit","lockerLimit","smsCredits","whatsappCredits","storageLimitBytes","apiAccess","exportAccess","advancedReports","freeTrial","trialDays","backupPolicy","supportLevel","tierType","active"] as const;
const projection:AuditProjectionPolicy=Object.freeze({revision:'int32',monthlyMinor:'uint63',yearlyMinor:'uint63',halfYearlyMinor:'uint63',branchLimit:'int32',memberLimit:'int32',adminLimit:'int32',staffLimit:'int32',seatLimit:'int32',lockerLimit:'int32',smsCredits:'int32',whatsappCredits:'int32',storageLimitBytes:'uint63',apiAccess:'boolean',exportAccess:'boolean',advancedReports:'boolean',freeTrial:'boolean',trialDays:'int32',backupPolicy:['DAILY','WEEKLY','REALTIME'],supportLevel:['STANDARD','PRIORITY','DEDICATED'],tierType:['STARTER','PROFESSIONAL','ENTERPRISE','CUSTOM'],isPopular:'boolean',active:'boolean'});
const err='PLANS.ACTIVATION.INVALID';
function auditValue(value:PlanSnapshot|null):unknown {
 return value;
}
function readContext(value:TrustedPlanRequest):Readonly<TrustedPlanRequest>{
 const actorId=own(value,'actorId',err),accessToken=own(value,'accessToken',err),requestId=own(value,'requestId',err),ipAddress=own(value,'ipAddress',err);
 if(!uuid(actorId)||!uuid(requestId)||typeof accessToken!=='string'||accessToken.length===0||accessToken.length>16384||(ipAddress!==null&&(typeof ipAddress!=='string'||isIP(ipAddress)===0||ipAddress.includes('%'))))throw new InternalServerErrorException(err);
 return Object.freeze({actorId,accessToken,requestId,ipAddress});
}
/**
 * superadmin-plans-pricing-catalog-activation.service implementation.
 */
export class SuperadminPlansPricingCatalogActivationService {
 private readonly audit:CoreAuditAppendRepository;
 private readonly scopeKey:string;private readonly createPermission:string;private readonly replacePermission:string;private readonly currencies:ReadonlySet<string>;
 constructor(masterDatabase:string,private readonly repository:Repository,private readonly authority:Pick<CorePlatformCommandPolicyService,'authorize'>,private readonly retry:Pick<CoreIdempotencyCommandService<WriteTransaction>,'runOwnerPrepared'>,private readonly outbox:Pick<CoreResourceChangeOutboxRepository,'append'>,private readonly dependencies:PlanDependencyEvidence,config:PlanActivationConfiguration){
  const {scopeKey,createPermission,replacePermission,currencies}=config;
  const permission=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(v);
  if(!uuid(scopeKey)||!permission(createPermission)||!permission(replacePermission)||createPermission===replacePermission||!Array.isArray(currencies)||currencies.length===0||currencies.length>256||!currencies.every(c=>typeof c==='string'&&/^[A-Z]{3}$/.test(c))||new Set(currencies).size!==currencies.length)throw new InternalServerErrorException(err);
  this.scopeKey=scopeKey;this.createPermission=createPermission;this.replacePermission=replacePermission;this.currencies=new Set(currencies);
  this.audit=new CoreAuditAppendRepository(masterDatabase,projection);
 }
 async create(request:TrustedPlanRequest,key:unknown,input:unknown):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
  return this.run('CREATE',request,key,input,null,null);
 }
 async replace(request:TrustedPlanRequest,id:unknown,ifMatch:unknown,key:unknown,input:unknown):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
  if(!uuid(id))throw new InternalServerErrorException(err);
  return this.run('REPLACE',request,key,input,id,parsePlanIfMatch(ifMatch));
 }
 private async run(operation:Operation,request:TrustedPlanRequest,key:unknown,input:unknown,id:string|null,expectedRevision:number|null):Promise<IdempotencyReplay<Readonly<MutationResponse>>>{
  const context=readContext(request),{draft,candidate}=parsePlanWireDraft(input),revision=expectedRevision===null?0:expectedRevision+1;
  const statusCode=operation==='CREATE'?HttpStatus.CREATED:HttpStatus.OK,message=operation==='CREATE'?'Created':'Updated';
  const permission=operation==='CREATE'?this.createPermission:this.replacePermission;
  const eventType=operation==='CREATE'?'PLANS.PRICING_PLAN.CREATED':'PLANS.PRICING_PLAN.UPDATED';
  let result:IdempotencyReplay<Readonly<MutationResponse>>|undefined,roleId:string|undefined,persisted:PlanSnapshot|undefined;
  const active=(tx:WriteTransaction)=>{if(tx.queryRunner?.isTransactionActive!==true)throw new InternalServerErrorException('PLANS.COMMAND.TRANSACTION_REQUIRED');};
  // Reuse the original command path and fingerprint to avoid duplicate legacy operations.
  const command=new SuperadminPlansPricingCatalogWriteService(this.repository,{
   authorize:async target=>({allowed:true,actorId:context.actorId,scopeKey:this.scopeKey,requestId:context.requestId,operation:target.operation,resourceId:target.id})
  },{
   run:async(identity,work)=>{
    result=await this.retry.runOwnerPrepared(identity,{
     authorize:async tx=>{
      active(tx);
      const evidence=await this.authority.authorize(tx,context.accessToken,permission,true);
      active(tx);
      if(evidence.actorId!==context.actorId||!uuid(evidence.evidence.roleId))return false;
      roleId=evidence.evidence.roleId;return true;
     },
     execute:async tx=>{
      active(tx);
      const receipt=await work(tx);
      const saved=persisted;
      active(tx);
      if(!saved||saved.id!==receipt.id||saved.revision!==receipt.revision||!matchesPlanWireSnapshot(saved,candidate,id,revision))throw new InternalServerErrorException('PLANS.ACTIVATION.PERSISTED_STATE_MISMATCH');
      return {statusCode,body:{success:true,message,data:{...saved},requestId:context.requestId,statusCode}};
     },
     responsePolicy:{approve:response=>{
      try {
       const body=response.body;
       return response.statusCode===statusCode&&own(body,'message',err)===message&&own(body,'statusCode',err)===statusCode&&matchesPlanWireSnapshot(own(body,'data',err),candidate,id,revision);
      }catch{return false;}
     }}
    });
    const data=own(result.value.body,'data',err),receiptId=own(data,'id',err),receiptRevision=own(data,'revision',err);
    if(!uuid(receiptId)||receiptRevision!==revision)throw new InternalServerErrorException(err);
    return Object.freeze({id:receiptId,revision}) as WriteReceipt;
   }
  },{
   check:async(tx,state)=>{
    active(tx);
    if(!roleId||state.grant.actorId!==context.actorId)return false;
    if(state.candidate.currency!==null&&!this.currencies.has(state.candidate.currency))return false;
    if(state.current&&protectedFields.some(field=>state.current![field]!==state.candidate[field])){
     if(await this.dependencies.hasAnyReference(tx,state.current.id)!==false)return false;
    }
    active(tx);return true;
   }
  },{
   record:async(tx,state)=>{
    active(tx);
    if(!roleId)return false;
    const after=await this.repository.lockCurrent(tx,state.receipt.id,state.receipt.revision);
    active(tx);
    if(!matchesPlanWireSnapshot(after,state.candidate,state.target.id,state.receipt.revision))throw new InternalServerErrorException('PLANS.ACTIVATION.PERSISTED_STATE_MISMATCH');
    // Store the stable role ID obtained from locked database evidence, not a client role claim.
    await this.audit.append(tx,{actorId:context.actorId,actorRole:'role.'+roleId,operation:state.target.operation,resourceType:'PRICING_PLAN',resourceId:after.id,requestId:context.requestId,libraryId:null,ipAddress:context.ipAddress,oldValue:auditValue(state.current),newValue:auditValue(after)});
    active(tx);
    await this.outbox.append(tx,{eventType,aggregateId:after.id,revision:after.revision,requestId:context.requestId,libraryId:null});
    active(tx);persisted=after;return true;
   }
  });
  if(operation==='CREATE')await command.create(key,draft);else await command.replace(id,expectedRevision,key,draft);
  if(!result)throw new InternalServerErrorException(err);
  return result;
 }
}
