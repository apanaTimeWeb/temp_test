// RESPONSIBILITY: Compose shared-owner library draft commands and platform reads with verified platform permission and atomic audit/outbox.
// FLOW: LibraryDirectoryCommandController | LibraryDirectoryQueryService -> superadmin-libraries-overview-runtime.factory.ts

import {isIP} from 'node:net';

import { HttpStatus } from '@nestjs/common';

import {invariant,uuid} from '@/core/database/database-policy.js';
import {CorePlatformCommandPolicyService,type VerifiedPlatformIdentityPort,type PlatformPolicyConfiguration} from '@/core/authorization/services/core-platform-command-policy.service.js';
import {CorePlatformPermissionEvidenceRepository} from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import {CoreIdempotencyTransactionRepository} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import {prepareIdempotentCommand} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import {withIdempotencyLease} from '@/core/idempotency/services/core-idempotency-command.service.js';
import {CoreIdempotencyRedisLeaseService,type RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
import {CoreAuditAppendRepository} from '@/core/audit/repositories/core-audit-append.repository.js';
import {CoreResourceChangeOutboxRepository} from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
import {CoreLibraryDraftRepository,snapshotLibraryDraft,type LibraryTx,type LibraryReceipt,type LibraryCreateReceipt} from '@/core/tenant-registry/repositories/core-library-draft.repository.js';
import {CoreLibraryOrganizationRepository,snapshotOrganization,type OrganizationRead} from '@/core/tenant-registry/repositories/core-library-organization.repository.js';

import {SuperadminLibrariesOverviewReadRepository,type LibraryPage,type LibrarySummary} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-read.repository.js';
import {SuperadminLibrariesOverviewEnrichedDirectoryRepository,snapshotDirectoryFilter,type DirectoryPage} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-enriched-directory.repository.js';
import { LibrarySettingsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-settings.repository.js';
import { SuperadminLibrariesOverviewPlanOptionsRepository, type LibraryPlanOptionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-plan-options.repository.js';
import { SuperadminLibrariesOverviewPromotionValidatorRepository, type LibraryPromotionQuote } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-promotion-validator.repository.js';
import { SuperadminLibrariesOverviewAdminAccountRepository, type ProvisionedLibraryAdminReceipt } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.js';
import { parseLibraryAdminAccountCreateInput } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-admin-account-request.dto.js';
import { LibraryImpersonationRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-impersonation-request.dto.js';

import type {DataSource} from 'typeorm';
import type { DirectoryCommand } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-update-request.dto.js';
import type { IdempotencyReplay } from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import type { MutationResponse } from '@/core/idempotency/domain/core-idempotency-response.domain.js';

type Action='LIST'|'DETAIL'|'CREATE'|'REPLACE'|'DELETE'|'CONFIGURE_ORGANIZATION'|'READ_ORGANIZATION'|'READ_PLAN_DIRECTORY'|'SEARCH_OWNER'|'UPDATE_STATUS'|'UPDATE_SETTINGS';
export interface LibraryRuntimeConfig {readonly masterDatabase:string;readonly scopeKey:string;readonly platform:PlatformPolicyConfiguration;readonly permissions:Readonly<Record<Exclude<Action,'DELETE'|'CONFIGURE_ORGANIZATION'|'READ_ORGANIZATION'|'READ_PLAN_DIRECTORY'|'SEARCH_OWNER'|'UPDATE_STATUS'|'UPDATE_SETTINGS'>,string>&{DELETE?:string;CONFIGURE_ORGANIZATION?:string;READ_ORGANIZATION?:string;READ_PLAN_DIRECTORY?:string;SEARCH_OWNER?:string;UPDATE_STATUS?:string;UPDATE_SETTINGS?:string}>;readonly redis:{namespace:string;ttlMs:number}}
export interface LibraryRequest {readonly token:string;readonly requestId:string;readonly ipAddress:string|null}
import {normalizeLibraryDirectoryFilter} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-domain/superadmin-libraries-overview-directory-filter.domain.js';
export interface LibraryOperations {executeCommand(key:string,command:DirectoryCommand):Promise<IdempotencyReplay<Readonly<MutationResponse>>>;softDelete(id:string,key:string,expectedRevision:number|null):Promise<IdempotencyReplay<Readonly<MutationResponse>>>;createAdminAccount(libraryId:string,key:string,input:unknown):Promise<Readonly<ProvisionedLibraryAdminReceipt>>;startImpersonation(libraryId:string,key:string,input:unknown):Promise<Readonly<{libraryId:string;auditLogged:boolean;requestId:string;expiresAt:string}>>;createConfigured(key:string,draftInput:unknown,organizationInput:unknown):Promise<Readonly<LibraryReceipt>>;listPlanOptions():Promise<readonly LibraryPlanOptionRecord[]>;validatePromotion(code:string,planId:string,billingCycle:'MONTHLY'|'HALF_YEARLY'|'YEARLY'):Promise<Readonly<LibraryPromotionQuote>>;listEnriched(page:number,limit:number,input:unknown):Promise<Readonly<DirectoryPage>>;readOrganization(id:string):Promise<Readonly<OrganizationRead>|null>;configureOrganization(id:string,expected:number,key:string,input:unknown):Promise<Readonly<LibraryReceipt>>;listFiltered(page:number,limit:number,input:unknown):Promise<Readonly<LibraryPage>>;list(page:number,limit:number):Promise<Readonly<LibraryPage>>;detail(id:string):Promise<Readonly<LibrarySummary>|null>;create(key:string,input:unknown):Promise<Readonly<LibraryReceipt>>;replace(id:string,expected:number,key:string,input:unknown):Promise<Readonly<LibraryReceipt>>}
export interface LibraryRuntime {forRequest(input:LibraryRequest):Promise<LibraryOperations>}
export interface LibraryPlanAttachInput {readonly libraryId:string;readonly planId:string;readonly actorId:string;readonly billingCycle:'MONTHLY'|'HALF_YEARLY'|'YEARLY';readonly isTrial:boolean;readonly couponCode?:string;readonly idempotencyKey?:string}
export async function bindLibraryRuntime(source:DataSource,identity:VerifiedPlatformIdentityPort,redis:RedisLeaseCommandPort,c:LibraryRuntimeConfig,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void,onLibraryAccessChanged?:(libraryId:string)=>Promise<void>|void,onLibraryCreatedWithPlan?:(tx:LibraryTx,input:LibraryPlanAttachInput)=>Promise<void>,onTenantUsersRevoked?:(userIds:readonly string[])=>Promise<void>|void):Promise<LibraryRuntime>{
 const permissions=Object.freeze({...c.permissions}),keys=[permissions.LIST,permissions.DETAIL,permissions.CREATE,permissions.REPLACE],db=c.masterDatabase,scopeKey=c.scopeKey;
 invariant(uuid(scopeKey)&&scopeKey===scopeKey.toLowerCase()&&new Set(keys).size===4&&keys.every(k=>typeof k==='string'&&c.platform.permissions.includes(k)),'LIBRARY.CONFIG.INVALID');
 const organizationPermission=permissions.CONFIGURE_ORGANIZATION;
 invariant(organizationPermission===undefined||(typeof organizationPermission==='string'&&!keys.includes(organizationPermission)&&c.platform.permissions.includes(organizationPermission)),'LIBRARY.CONFIG.INVALID');
 const readOrganizationPermission=permissions.READ_ORGANIZATION;
 invariant(readOrganizationPermission===undefined||(typeof readOrganizationPermission==='string'&&!keys.includes(readOrganizationPermission)&&readOrganizationPermission!==organizationPermission&&c.platform.permissions.includes(readOrganizationPermission)),'LIBRARY.CONFIG.INVALID');
 const additional=[permissions.DELETE,permissions.READ_PLAN_DIRECTORY,permissions.SEARCH_OWNER,permissions.UPDATE_STATUS,permissions.UPDATE_SETTINGS].filter(x=>x!==undefined);invariant(new Set(additional).size===additional.length&&additional.every(k=>typeof k==='string'&&!keys.includes(k)&&k!==organizationPermission&&k!==readOrganizationPermission&&c.platform.permissions.includes(k)),'LIBRARY.CONFIG.INVALID');
 const settings=new LibrarySettingsRepository(db);
 const adminAccounts=new SuperadminLibrariesOverviewAdminAccountRepository();
 const enriched=new SuperadminLibrariesOverviewEnrichedDirectoryRepository(db),planOptionsRepo=new SuperadminLibrariesOverviewPlanOptionsRepository(db),promoValidatorRepo=new SuperadminLibrariesOverviewPromotionValidatorRepository(db),directoryAudit=new CoreAuditAppendRepository(db,{ownerSearch:'boolean'});
 const organization=new CoreLibraryOrganizationRepository(db),readAudit=new CoreAuditAppendRepository(db,{revision:'int32'});
 const policy=new CorePlatformCommandPolicyService(identity,new CorePlatformPermissionEvidenceRepository(db),c.platform),retry=await CoreIdempotencyTransactionRepository.bind(source,db),leases=new CoreIdempotencyRedisLeaseService(redis,c.redis);
 const reads=new SuperadminLibrariesOverviewReadRepository(db),writes=new CoreLibraryDraftRepository(db),audit=new CoreAuditAppendRepository(db,{revision:'int32',status:['DRAFT']}),outbox=new CoreResourceChangeOutboxRepository(db);
 return Object.freeze({async forRequest(input:LibraryRequest):Promise<LibraryOperations>{
  const {token,requestId,ipAddress}=input;invariant(typeof token==='string'&&token.length>0&&token.length<=16384&&uuid(requestId)&&(ipAddress===null||typeof ipAddress==='string'&&isIP(ipAddress)!==0&&!ipAddress.includes('%')),'LIBRARY.REQUEST.INVALID');
  const v=await identity.verifyAccessToken(token) as {actorId?:unknown;sessionId?:unknown;expiresAtMs?:unknown};invariant(v&&uuid(v.actorId)&&uuid(v.sessionId)&&typeof v.expiresAtMs==='number'&&Number.isSafeInteger(v.expiresAtMs)&&v.expiresAtMs>Date.now(),'LIBRARY.FORBIDDEN');const actor=v.actorId.toLowerCase(),session=v.sessionId.toLowerCase();
  async function auth(tx:LibraryTx,action:Action,lock:boolean):Promise<Awaited<ReturnType<typeof policy.authorize>>>{const permission=permissions[action];invariant(typeof permission==='string','LIBRARY.FORBIDDEN');const grant=await policy.authorize(tx,token,permission,lock);invariant(grant.actorId.toLowerCase()===actor&&grant.sessionId.toLowerCase()===session,'LIBRARY.FORBIDDEN');return grant;}
  async function read<T>(action:'LIST'|'DETAIL',work:(tx:LibraryTx)=>Promise<T>):Promise<T>{const result=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,action,false);return work(tx);});await source.transaction('REPEATABLE READ',tx=>auth(tx,action,false));return result;}
  async function mutate(id:string|null,expected:number|null,key:string,input:unknown):Promise<Readonly<LibraryReceipt>>{
   const draft=snapshotLibraryDraft(input),action=id===null?'CREATE':'REPLACE',type=id===null?'LIBRARIES.LIBRARY.CREATED':'LIBRARIES.LIBRARY.UPDATED';
   const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:id??scopeKey,operation:'libraries.draft.'+action.toLowerCase(),key},{id,expected,draft});
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,action,true);return true;},async tx=>{
    const result=id===null?await writes.create(tx,draft):await writes.replace(tx,id,expected!,draft);const grant=await auth(tx,action,true);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:type,resourceType:'LIBRARY',resourceId:result.id,requestId,libraryId:result.id,ipAddress,oldValue:expected===null?null:{revision:expected,status:'DRAFT'},newValue:{revision:result.revision,status:'DRAFT'}});
    await outbox.append(tx,{eventType:type,aggregateId:result.id,revision:result.revision,requestId,libraryId:result.id});return result;
   }))).value;
  }
  async function executeCommand(key:string,command:DirectoryCommand):Promise<IdempotencyReplay<Readonly<MutationResponse>>> {
   const permissionsByKind = {create:'CREATE',replace:'REPLACE',status:'UPDATE_STATUS',settings:'UPDATE_SETTINGS'} as const;
   const action = permissionsByKind[command.kind];
   const create = command.kind === 'create';
   const statusCode = create ? HttpStatus.CREATED : HttpStatus.OK;
   const revision = command.kind === 'create' ? (command.organization ? 1 : 0) + (command.status && command.status !== 'DRAFT' ? 1 : 0) : command.revision+1;
   const target = command.kind === 'create' ? scopeKey : command.id;
   const identity = prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'libraries.directory.'+command.kind,key},command).identity;
   const authorize = async (tx:LibraryTx) => { await auth(tx,action,true); return true; };
   const createdStatus = command.kind === 'create' ? (command.status ?? 'DRAFT') : null;
   const message = create ? (createdStatus === 'DRAFT' ? 'Library draft created' : 'Library created') : 'Library updated';
   const approve = (response:Readonly<MutationResponse>) => {
    const body=response.body as {message?:unknown;data?:Record<string,unknown>}|null;
    const data=body?.data;
    if(response.statusCode!==statusCode||body?.message!==message||!data||!uuid(data.id)||(!create&&data.id!==target)||data.revision!==revision)return false;
    return create ? Object.keys(data).length===4 && typeof data.code==='string' && data.status===createdStatus : Object.keys(data).length===2;
   };
   let createdLibraryId:string|null=null;
   let revokedUserIds:string[]=[];
   const replay = await withIdempotencyLease(leases,identity,report,()=>retry.runAuthorizedResponse(identity,{approve},authorize,async tx=>{
    let receipt:LibraryReceipt;
    let createReceipt:LibraryCreateReceipt|null=null;
    if(command.kind==='create'){
     createReceipt=await writes.createWithResolvedCode(tx,{code:command.code,name:command.name,city:command.city});
     receipt={id:createReceipt.id,revision:createReceipt.revision};
     if(command.organization){
      receipt=await organization.configure(tx,receipt.id,receipt.revision,command.organization);
     }
     if(command.status&&command.status!=='DRAFT'){
      const sRaw=await tx.query("UPDATE public.libraries SET status=$4,timezone=COALESCE(NULLIF(btrim(timezone),''),'Asia/Kolkata'),revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND revision=$2 AND current_database()=$3 AND status='DRAFT' AND deleted_at IS NULL RETURNING id::text AS id,revision",[receipt.id,receipt.revision,db,command.status]);
      const sRows=(Array.isArray(sRaw)&&Array.isArray(sRaw[0])?sRaw[0]:sRaw) as Array<{id?:string;revision?:number}>;
      invariant(Array.isArray(sRows)&&sRows.length===1&&sRows[0]?.id===receipt.id&&sRows[0].revision===receipt.revision+1,'LIBRARY.MUTATION.CONFLICT');
      receipt={id:receipt.id,revision:receipt.revision+1};
     }
     if(command.planId&&onLibraryCreatedWithPlan){
      await onLibraryCreatedWithPlan(tx,{libraryId:receipt.id,planId:command.planId,actorId:actor,billingCycle:command.billingCycle??'MONTHLY',isTrial:command.isTrial??command.status==='TRIAL',...(command.couponCode?{couponCode:command.couponCode}:{}),idempotencyKey:key});
     }
     createdLibraryId=receipt.id;
    }
    else if(command.kind==='replace') receipt=await writes.replace(tx,command.id,command.revision,command.draft);
    else {
     receipt=await settings.update(tx,command);
     if(command.kind==='status'&&['SUSPENDED','MAINTENANCE','DRAFT'].includes(String(command.status??'').toUpperCase())){
      const uRaw=await tx.query("SELECT DISTINCT rua.user_id::text AS user_id FROM public.role_user_assignments rua WHERE rua.library_id=$1::uuid AND rua.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM public.role_user_assignments sa JOIN public.roles r ON r.id=sa.role_id AND r.deleted_at IS NULL WHERE sa.user_id=rua.user_id AND sa.deleted_at IS NULL AND LOWER(r.name)='superadmin')",[command.id]);
      const uRows=(Array.isArray(uRaw)&&Array.isArray(uRaw[0])?uRaw[0]:uRaw) as Array<{user_id?:string}>;
      revokedUserIds=uRows.map(r=>r.user_id).filter((uid):uid is string=>typeof uid==='string'&&uid.length>0);
     }
    }
    const grant=await auth(tx,action,true);
    const eventType=create?'LIBRARIES.LIBRARY.CREATED':'LIBRARIES.LIBRARY.UPDATED';
    await readAudit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.DIRECTORY.'+command.kind.toUpperCase(),
      resourceType:'LIBRARY',resourceId:receipt.id,libraryId:receipt.id,requestId,ipAddress,
      oldValue:command.kind==='create'?null:{revision:command.revision},newValue:{revision:receipt.revision}});
    if(create&&receipt.revision>0){
     await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.CREATED',aggregateId:receipt.id,revision:0,requestId,libraryId:receipt.id});
     await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.UPDATED',aggregateId:receipt.id,revision:receipt.revision,requestId,libraryId:receipt.id});
    } else {
     await outbox.append(tx,{eventType,aggregateId:receipt.id,revision:receipt.revision,requestId,libraryId:receipt.id});
    }
    const responseData: Record<string, string | number> = createReceipt&&createdStatus!==null?{id:receipt.id,revision:receipt.revision,code:createReceipt.code,status:createdStatus}:{id:receipt.id,revision:receipt.revision};
    return {statusCode,body:{success:true,message,requestId,data:responseData}};
   }));
   if(!replay.replayed&&onLibraryAccessChanged){
    if(command.kind==='status'||command.kind==='settings') await onLibraryAccessChanged(target);
    else if(command.kind==='create'&&createdLibraryId&&(command.planId||command.status)) await onLibraryAccessChanged(createdLibraryId);
   }
   if(!replay.replayed&&revokedUserIds.length>0&&onTenantUsersRevoked){
    await onTenantUsersRevoked(revokedUserIds);
   }
   return replay;
  }
  async function configureOrganization(id:string,expected:number,key:string,input:unknown):Promise<Readonly<LibraryReceipt>>{
   invariant(typeof organizationPermission==='string','LIBRARY.FORBIDDEN');invariant(uuid(id)&&Number.isInteger(expected)&&expected>=0&&expected<2147483647,'LIBRARY.ORGANIZATION.INVALID');
   const target=id.toLowerCase(),data=snapshotOrganization(input),{identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'libraries.draft.configure-organization',key},{id:target,expected,data});
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,async tx=>{await auth(tx,'CONFIGURE_ORGANIZATION',true);return true;},async tx=>{
    const result=await organization.configure(tx,target,expected,data),grant=await auth(tx,'CONFIGURE_ORGANIZATION',true);
    await audit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.LIBRARY.UPDATED',resourceType:'LIBRARY',resourceId:target,requestId,libraryId:target,ipAddress,oldValue:{revision:expected,status:'DRAFT'},newValue:{revision:result.revision,status:'DRAFT'}});
    await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.UPDATED',aggregateId:target,revision:result.revision,requestId,libraryId:target});return result;
   }))).value;
  }
  async function readOrganization(id:string):Promise<Readonly<OrganizationRead>|null>{
   invariant(typeof readOrganizationPermission==='string','LIBRARY.FORBIDDEN');invariant(uuid(id),'LIBRARY.ORGANIZATION.INVALID');
   const target=id.toLowerCase();
   const result=await source.transaction('REPEATABLE READ',async tx=>{
    const grant=await auth(tx,'READ_ORGANIZATION',false),value=await organization.read(tx,target);
    if(value!==null)await readAudit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.ORGANIZATION.READ',resourceType:'LIBRARY',resourceId:target,requestId,libraryId:target,ipAddress,oldValue:null,newValue:{revision:value.revision}});
    return value;
   });
   await source.transaction('REPEATABLE READ',tx=>auth(tx,'READ_ORGANIZATION',false));return result;
  }
  // The first wizard step may create and configure a DRAFT in one master transaction.
  // Never create credentials, subscription, tenant DB, branches or an ACTIVE business state here.
  async function createConfigured(key:string,draftInput:unknown,organizationInput:unknown):Promise<Readonly<LibraryReceipt>>{
   invariant(typeof organizationPermission==='string','LIBRARY.FORBIDDEN');
   const draft=snapshotLibraryDraft(draftInput),data=snapshotOrganization(organizationInput);
   const {identity:scope}=prepareIdempotentCommand({actorId:actor,scopeKey,operation:'libraries.draft.create-configured',key},{draft,data});
   async function authorize(tx:LibraryTx):Promise<boolean>{await auth(tx,'CREATE',true);await auth(tx,'CONFIGURE_ORGANIZATION',true);return true;}
   return (await withIdempotencyLease(leases,scope,report,()=>retry.runAuthorizedReceipt(scope,authorize,async tx=>{
    const created=await writes.create(tx,draft),configured=await organization.configure(tx,created.id,created.revision,data);
    invariant(configured.id===created.id&&created.revision===0&&configured.revision===1,'LIBRARY.DRAFT.CONFLICT');
    const createGrant=await auth(tx,'CREATE',true),configureGrant=await auth(tx,'CONFIGURE_ORGANIZATION',true);
    await audit.append(tx,{actorId:actor,actorRole:createGrant.evidence.roleId,operation:'LIBRARIES.LIBRARY.CREATED',resourceType:'LIBRARY',resourceId:created.id,requestId,libraryId:created.id,ipAddress,oldValue:null,newValue:{revision:0,status:'DRAFT'}});
    await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.CREATED',aggregateId:created.id,revision:0,requestId,libraryId:created.id});
    await audit.append(tx,{actorId:actor,actorRole:configureGrant.evidence.roleId,operation:'LIBRARIES.LIBRARY.UPDATED',resourceType:'LIBRARY',resourceId:created.id,requestId,libraryId:created.id,ipAddress,oldValue:{revision:0,status:'DRAFT'},newValue:{revision:1,status:'DRAFT'}});
    await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.UPDATED',aggregateId:created.id,revision:1,requestId,libraryId:created.id});
    return configured;
   }))).value;
  }
  async function listPlanOptions():Promise<readonly LibraryPlanOptionRecord[]>{
   const result=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,'READ_PLAN_DIRECTORY',false);return planOptionsRepo.listActive(tx);});
   await source.transaction('REPEATABLE READ',tx=>auth(tx,'READ_PLAN_DIRECTORY',false));
   return result;
  }
  async function validatePromotion(code:string,planId:string,billingCycle:'MONTHLY'|'HALF_YEARLY'|'YEARLY'):Promise<Readonly<LibraryPromotionQuote>>{
   const result=await source.transaction('REPEATABLE READ',async tx=>{await auth(tx,'READ_PLAN_DIRECTORY',false);return promoValidatorRepo.validateForPlan(tx,code,planId,billingCycle);});
   await source.transaction('REPEATABLE READ',tx=>auth(tx,'READ_PLAN_DIRECTORY',false));
   return result;
  }
  async function listEnriched(page:number,limit:number,input:unknown):Promise<Readonly<DirectoryPage>>{
   const filter=snapshotDirectoryFilter(input);
   async function authorize(tx:LibraryTx):Promise<void>{await auth(tx,'LIST',false);await auth(tx,'READ_PLAN_DIRECTORY',false);if(filter.includeOwner)await auth(tx,'SEARCH_OWNER',false);}
   const result=await source.transaction('REPEATABLE READ',async tx=>{await authorize(tx);const value=await enriched.list(tx,page,limit,filter);if(filter.includeOwner){const grant=await auth(tx,'SEARCH_OWNER',false);await directoryAudit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.DIRECTORY.OWNER_SEARCH',resourceType:'LIBRARY_DIRECTORY',resourceId:scopeKey,requestId,libraryId:null,ipAddress,oldValue:null,newValue:{ownerSearch:true}});}return value;});
   await source.transaction('REPEATABLE READ',authorize);return result;
  }
  async function createAdminAccount(libraryId:string,key:string,input:unknown):Promise<Readonly<ProvisionedLibraryAdminReceipt>>{
   invariant(uuid(libraryId)&&typeof key==='string'&&key.trim().length>0,'LIBRARY.ADMIN.INVALID');
   const target=libraryId.toLowerCase(),parsed=parseLibraryAdminAccountCreateInput(input);
   return source.transaction(async tx=>{
    const grant=await auth(tx,'CREATE',true);
    const receipt=await adminAccounts.provisionMainAdmin(tx,target,parsed);
    await readAudit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.ADMIN.PROVISIONED',resourceType:'LIBRARY_ADMIN',resourceId:receipt.id,requestId,libraryId:target,ipAddress,oldValue:null,newValue:{revision:0}});
    await outbox.append(tx,{eventType:'AUTHORIZATION.ASSIGNMENT.CREATED',aggregateId:receipt.id,revision:0,requestId,libraryId:target});
    return receipt;
   });
  }
  async function startImpersonation(libraryId:string,key:string,input:unknown):Promise<Readonly<{libraryId:string;auditLogged:boolean;requestId:string;expiresAt:string}>>{
   invariant(uuid(libraryId)&&typeof key==='string'&&key.trim().length>0,'LIBRARY.IMPERSONATION.INVALID');
   const parsed=LibraryImpersonationRequestSchema.safeParse(input);
   invariant(parsed.success,'LIBRARY.IMPERSONATION.VALIDATION_FAILED');
   const target=libraryId.toLowerCase();
   const expiresAt=new Date(Date.now()+30*60_000).toISOString();
   return source.transaction('REPEATABLE READ',async tx=>{
    const grant=await auth(tx,'DETAIL',false);
    const lib=await reads.detail(tx,target);
    invariant(lib!==null,'LIBRARY.NOT_FOUND');
    await readAudit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.IMPERSONATION.STARTED',resourceType:'LIBRARY',resourceId:target,requestId,libraryId:target,ipAddress,oldValue:null,newValue:{revision:lib.revision,reason:parsed.data.reason,expiresAt,breakGlass:true}});
    await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.UPDATED',aggregateId:target,revision:Math.max(1,lib.revision),requestId,libraryId:target});
    return Object.freeze({libraryId:target,auditLogged:true,requestId,expiresAt});
   });
  }
  async function softDelete(id:string,key:string,expectedRevision:number|null):Promise<IdempotencyReplay<Readonly<MutationResponse>>> {
   invariant(uuid(id)&&typeof key==='string'&&key.trim().length>0,'LIBRARY.DELETE.INVALID');
   if(expectedRevision!==null){invariant(Number.isInteger(expectedRevision)&&expectedRevision>=0&&expectedRevision<2147483647,'LIBRARY.DELETE.INVALID');}
   const target=id.toLowerCase();
   const deleteAction:Action=permissions.DELETE?'DELETE':permissions.UPDATE_STATUS?'UPDATE_STATUS':'REPLACE';
   const identityScope=prepareIdempotentCommand({actorId:actor,scopeKey:target,operation:'libraries.directory.delete',key},{id:target,expectedRevision}).identity;
   const authorize=async(tx:LibraryTx)=>{await auth(tx,deleteAction,true);return true;};
   const approve=(response:Readonly<MutationResponse>)=>{
    const body=response.body as {message?:unknown;data?:Record<string,unknown>}|null;
    const data=body?.data;
    return response.statusCode===HttpStatus.OK&&body?.message==='Library deleted'&&!!data&&uuid(data.id)&&data.id===target&&data.deleted===true&&typeof data.revision==='number';
   };
   let deletedRevokedUserIds:string[]=[];
   const replay = await withIdempotencyLease(leases,identityScope,report,()=>retry.runAuthorizedResponse(identityScope,{approve},authorize,async tx=>{
    // Collect active non-superadmin user IDs BEFORE softDelete cascades deleted_at onto role_user_assignments.
    const uRaw=await tx.query("SELECT DISTINCT rua.user_id::text AS user_id FROM public.role_user_assignments rua WHERE rua.library_id=$1::uuid AND rua.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM public.role_user_assignments sa JOIN public.roles r ON r.id=sa.role_id AND r.deleted_at IS NULL WHERE sa.user_id=rua.user_id AND sa.deleted_at IS NULL AND LOWER(r.name)='superadmin')",[target]);
    const uRows=(Array.isArray(uRaw)&&Array.isArray(uRaw[0])?uRaw[0]:uRaw) as Array<{user_id?:string}>;
    deletedRevokedUserIds=uRows.map(r=>r.user_id).filter((uid):uid is string=>typeof uid==='string'&&uid.length>0);
    const receipt=await settings.softDelete(tx,target,expectedRevision);
    const grant=await auth(tx,deleteAction,true);
    await readAudit.append(tx,{actorId:actor,actorRole:grant.evidence.roleId,operation:'LIBRARIES.DIRECTORY.DELETE',resourceType:'LIBRARY',resourceId:receipt.id,libraryId:receipt.id,requestId,ipAddress,oldValue:{revision:receipt.priorRevision},newValue:{revision:receipt.revision}});
    await outbox.append(tx,{eventType:'LIBRARIES.LIBRARY.DELETED',aggregateId:receipt.id,revision:receipt.revision,requestId,libraryId:receipt.id});
    return {statusCode:HttpStatus.OK,body:{success:true,message:'Library deleted',requestId,data:{id:receipt.id,revision:receipt.revision,deleted:true}}};
   }));
   if(!replay.replayed&&onLibraryAccessChanged){
    await onLibraryAccessChanged(target);
   }
   if(!replay.replayed&&deletedRevokedUserIds.length>0&&onTenantUsersRevoked){
    await onTenantUsersRevoked(deletedRevokedUserIds);
   }
   return replay;
  }
  return Object.freeze({executeCommand,softDelete,createAdminAccount,startImpersonation,configureOrganization,readOrganization,listPlanOptions,validatePromotion,listEnriched,createConfigured,async listFiltered(page:number,limit:number,input:unknown):Promise<Readonly<LibraryPage>>{const filter=normalizeLibraryDirectoryFilter(input);return read('LIST',tx=>reads.listFiltered(tx,page,limit,filter));},async list(page:number,limit:number):Promise<Readonly<LibraryPage>>{return read('LIST',tx=>reads.list(tx,page,limit));},async detail(id:string):Promise<Readonly<LibrarySummary>|null>{return read('DETAIL',tx=>reads.detail(tx,id));},async create(key:string,input:unknown):Promise<Readonly<LibraryReceipt>>{return mutate(null,null,key,input);},async replace(id:string,expected:number,key:string,input:unknown):Promise<Readonly<LibraryReceipt>>{invariant(uuid(id)&&Number.isInteger(expected)&&expected>=0&&expected<2147483647,'LIBRARY.DRAFT.INVALID');return mutate(id.toLowerCase(),expected,key,input);}});
 }});
}
